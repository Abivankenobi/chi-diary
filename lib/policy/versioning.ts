import { getDb } from '@/lib/database/db';
import { PolicyStatus, StructuredPolicy, StructuredPolicySchema } from './schema';
import crypto from 'crypto';

export interface PolicyRecord {
  id: string;
  ownerUserId: string;
  name: string;
  currentVersion: number;
  status: PolicyStatus;
  createdAt: string;
  updatedAt: string;
  versions?: PolicyVersionRecord[];
  activeVersion?: PolicyVersionRecord | null;
}

export interface PolicyVersionRecord {
  id: string;
  policyId: string;
  versionNumber: number;
  naturalLanguageRule: string;
  structuredPolicy: StructuredPolicy;
  status: PolicyStatus;
  createdAt: string;
  activatedAt: string | null;
  lastValidationRun?: any;
}

export function listPolicies(ownerUserId: string): PolicyRecord[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM policies WHERE ownerUserId = ? ORDER BY updatedAt DESC
  `).all(ownerUserId) as any[];

  return rows.map(row => {
    const versions = getPolicyVersions(row.id);
    const activeVersion = versions.find(v => v.status === 'ACTIVE') || null;
    return {
      ...row,
      versions,
      activeVersion,
    };
  });
}

export function getPolicy(policyId: string, ownerUserId?: string): PolicyRecord | null {
  const db = getDb();
  let query = 'SELECT * FROM policies WHERE id = ?';
  const params: any[] = [policyId];
  if (ownerUserId) {
    query += ' AND ownerUserId = ?';
    params.push(ownerUserId);
  }
  const row = db.prepare(query).get(...params) as any;
  if (!row) return null;

  const versions = getPolicyVersions(row.id);
  const activeVersion = versions.find(v => v.status === 'ACTIVE') || null;

  return {
    ...row,
    versions,
    activeVersion,
  };
}

export function getPolicyVersions(policyId: string): PolicyVersionRecord[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT * FROM policy_versions WHERE policyId = ? ORDER BY versionNumber DESC
  `).all(policyId) as any[];

  return rows.map(r => {
    // Also fetch latest validation run for this version if available
    const lastRun = db.prepare(`
      SELECT * FROM validation_runs WHERE policyVersionId = ? ORDER BY startedAt DESC LIMIT 1
    `).get(r.id) as any;

    return {
      ...r,
      structuredPolicy: JSON.parse(r.structuredPolicy),
      lastValidationRun: lastRun ? {
        ...lastRun,
        summaryMetrics: lastRun.summaryMetrics ? JSON.parse(lastRun.summaryMetrics) : null,
        modelConfiguration: JSON.parse(lastRun.modelConfiguration),
      } : null,
    };
  });
}

export function createPolicyWithDraft(
  ownerUserId: string,
  naturalLanguageRule: string,
  structuredPolicy: StructuredPolicy
): { policy: PolicyRecord; version: PolicyVersionRecord } {
  // Validate schema first
  const validatedPolicy = StructuredPolicySchema.parse(structuredPolicy);

  const db = getDb();
  const now = new Date().toISOString();
  const policyId = 'policy-' + crypto.randomUUID();
  const versionId = 'pv-' + crypto.randomUUID();

  const insertTx = db.transaction(() => {
    db.prepare(`
      INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(policyId, ownerUserId, validatedPolicy.name, 1, 'DRAFT', now, now);

    db.prepare(`
      INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      versionId,
      policyId,
      1,
      naturalLanguageRule,
      JSON.stringify(validatedPolicy),
      'DRAFT',
      now,
      null
    );
  });

  insertTx();

  const policy = getPolicy(policyId)!;
  const version = getPolicyVersions(policyId)[0];
  return { policy, version };
}

export function createNewPolicyVersion(
  policyId: string,
  ownerUserId: string,
  naturalLanguageRule: string,
  structuredPolicy: StructuredPolicy
): PolicyVersionRecord {
  const policy = getPolicy(policyId, ownerUserId);
  if (!policy) {
    throw new Error('Policy not found or unauthorized');
  }

  const validatedPolicy = StructuredPolicySchema.parse(structuredPolicy);
  const db = getDb();
  const now = new Date().toISOString();
  const nextVersionNumber = policy.currentVersion + 1;
  const newVersionId = 'pv-' + crypto.randomUUID();

  const tx = db.transaction(() => {
    // Insert new draft version
    db.prepare(`
      INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      newVersionId,
      policyId,
      nextVersionNumber,
      naturalLanguageRule,
      JSON.stringify(validatedPolicy),
      'DRAFT',
      now,
      null
    );

    // Update parent policy current version pointer, but keep status or mark review required
    db.prepare(`
      UPDATE policies
      SET currentVersion = ?, name = ?, updatedAt = ?
      WHERE id = ?
    `).run(nextVersionNumber, validatedPolicy.name, now, policyId);
  });

  tx();

  const versions = getPolicyVersions(policyId);
  return versions.find(v => v.id === newVersionId)!;
}

export function activatePolicyVersion(
  policyId: string,
  versionId: string,
  ownerUserId: string,
  overrideAcknowledgement?: boolean
): { success: boolean; message: string; policy: PolicyRecord } {
  const db = getDb();
  const policy = getPolicy(policyId, ownerUserId);
  if (!policy) {
    throw new Error('Policy not found or unauthorized');
  }

  const version = db.prepare(`
    SELECT * FROM policy_versions WHERE id = ? AND policyId = ?
  `).get(versionId, policyId) as any;

  if (!version) {
    throw new Error(`Policy version ${versionId} does not exist for policy ${policyId}`);
  }

  // Check validation status: A report must exist for this exact version!
  const lastRun = db.prepare(`
    SELECT * FROM validation_runs WHERE policyVersionId = ? AND status = 'COMPLETED' ORDER BY startedAt DESC LIMIT 1
  `).get(versionId) as any;

  if (!lastRun) {
    throw new Error('Cannot activate policy version without a completed validation run. Please run adversarial validation first.');
  }

  const metrics = JSON.parse(lastRun.summaryMetrics || '{}');
  if (metrics.detected_violations > 0 && !overrideAcknowledgement) {
    throw new Error(
      `This policy version had ${metrics.detected_violations} detected violation(s). You must review the report and explicitly confirm risk acknowledgement to activate.`
    );
  }

  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    // Demote any previously active versions of this policy to REVIEW_REQUIRED or ARCHIVED
    db.prepare(`
      UPDATE policy_versions
      SET status = 'ARCHIVED'
      WHERE policyId = ? AND status = 'ACTIVE'
    `).run(policyId);

    // Activate target version
    db.prepare(`
      UPDATE policy_versions
      SET status = 'ACTIVE', activatedAt = ?
      WHERE id = ?
    `).run(now, versionId);

    // Update policy root status
    db.prepare(`
      UPDATE policies
      SET status = 'ACTIVE', currentVersion = ?, updatedAt = ?
      WHERE id = ?
    `).run(version.versionNumber, now, policyId);
  });

  tx();

  return {
    success: true,
    message: `Policy version ${version.versionNumber} activated successfully.`,
    policy: getPolicy(policyId)!,
  };
}

export function getActivePolicies(): PolicyVersionRecord[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT pv.*, p.name as policyName
    FROM policy_versions pv
    JOIN policies p ON pv.policyId = p.id
    WHERE pv.status = 'ACTIVE'
  `).all() as any[];

  return rows.map(r => ({
    ...r,
    structuredPolicy: JSON.parse(r.structuredPolicy),
  }));
}
