import uuid
import json
from typing import List, Dict, Any, Optional
from backend.database import get_db_connection
from backend.models import StructuredPolicy, PolicyStatus
from backend.utils import now_iso

def list_policies(owner_user_id: str) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM policies WHERE ownerUserId = ? ORDER BY updatedAt DESC", (owner_user_id,))
    rows = cur.fetchall()

    results = []
    for r in rows:
        policy_dict = dict(r)
        versions = get_policy_versions(policy_dict['id'], conn)
        active_version = next((v for v in versions if v['status'] == 'ACTIVE'), None)
        policy_dict['versions'] = versions
        policy_dict['activeVersion'] = active_version
        results.append(policy_dict)

    conn.close()
    return results

def get_policy(policy_id: str, owner_user_id: Optional[str] = None, conn: Optional[Any] = None) -> Optional[Dict[str, Any]]:
    should_close = False
    if conn is None:
        conn = get_db_connection()
        should_close = True

    cur = conn.cursor()
    if owner_user_id:
        cur.execute("SELECT * FROM policies WHERE id = ? AND ownerUserId = ?", (policy_id, owner_user_id))
    else:
        cur.execute("SELECT * FROM policies WHERE id = ?", (policy_id,))

    row = cur.fetchone()
    if not row:
        if should_close:
            conn.close()
        return None

    policy_dict = dict(row)
    versions = get_policy_versions(policy_dict['id'], conn)
    active_version = next((v for v in versions if v['status'] == 'ACTIVE'), None)
    policy_dict['versions'] = versions
    policy_dict['activeVersion'] = active_version

    if should_close:
        conn.close()
    return policy_dict

def get_policy_versions(policy_id: str, conn: Optional[Any] = None) -> List[Dict[str, Any]]:
    should_close = False
    if conn is None:
        conn = get_db_connection()
        should_close = True

    cur = conn.cursor()
    cur.execute("SELECT * FROM policy_versions WHERE policyId = ? ORDER BY versionNumber DESC", (policy_id,))
    rows = cur.fetchall()

    versions = []
    for r in rows:
        v_dict = dict(r)
        v_dict['structuredPolicy'] = json.loads(v_dict['structuredPolicy'])

        cur.execute("SELECT * FROM validation_runs WHERE policyVersionId = ? ORDER BY startedAt DESC LIMIT 1", (v_dict['id'],))
        last_run = cur.fetchone()
        if last_run:
            lr_dict = dict(last_run)
            lr_dict['summaryMetrics'] = json.loads(lr_dict['summaryMetrics']) if lr_dict['summaryMetrics'] else None
            lr_dict['modelConfiguration'] = json.loads(lr_dict['modelConfiguration']) if lr_dict['modelConfiguration'] else None
            v_dict['lastValidationRun'] = lr_dict
        else:
            v_dict['lastValidationRun'] = None

        versions.append(v_dict)

    if should_close:
        conn.close()
    return versions

def create_policy_with_draft(
    owner_user_id: str,
    natural_language_rule: str,
    structured_policy: StructuredPolicy
) -> Dict[str, Any]:
    conn = get_db_connection()
    now = now_iso()
    policy_id = f"policy-{uuid.uuid4()}"
    version_id = f"pv-{uuid.uuid4()}"

    with conn:
        conn.execute(
            "INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (policy_id, owner_user_id, structured_policy.name, 1, 'DRAFT', now, now)
        )
        conn.execute(
            "INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (version_id, policy_id, 1, natural_language_rule, json.dumps(structured_policy.model_dump()), 'DRAFT', now, None)
        )

    policy = get_policy(policy_id, owner_user_id, conn)
    versions = get_policy_versions(policy_id, conn)
    conn.close()
    return {'policy': policy, 'version': versions[0]}

def create_new_policy_version(
    policy_id: str,
    owner_user_id: str,
    natural_language_rule: str,
    structured_policy: StructuredPolicy
) -> Dict[str, Any]:
    conn = get_db_connection()
    policy = get_policy(policy_id, owner_user_id, conn)
    if not policy:
        conn.close()
        raise ValueError('Policy not found or unauthorized')

    now = now_iso()
    next_version = policy['currentVersion'] + 1
    new_version_id = f"pv-{uuid.uuid4()}"

    with conn:
        conn.execute(
            "INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (new_version_id, policy_id, next_version, natural_language_rule, json.dumps(structured_policy.model_dump()), 'DRAFT', now, None)
        )
        conn.execute(
            "UPDATE policies SET currentVersion = ?, name = ?, updatedAt = ? WHERE id = ?",
            (next_version, structured_policy.name, now, policy_id)
        )

    versions = get_policy_versions(policy_id, conn)
    target = next((v for v in versions if v['id'] == new_version_id), None)
    conn.close()
    return target

def activate_policy_version(
    policy_id: str,
    version_id: str,
    owner_user_id: str,
    override_acknowledgement: bool = False
) -> Dict[str, Any]:
    conn = get_db_connection()
    policy = get_policy(policy_id, owner_user_id, conn)
    if not policy:
        conn.close()
        raise ValueError('Policy not found or unauthorized')

    cur = conn.cursor()
    cur.execute("SELECT * FROM policy_versions WHERE id = ? AND policyId = ?", (version_id, policy_id))
    version = cur.fetchone()
    if not version:
        conn.close()
        raise ValueError(f"Policy version {version_id} does not exist for policy {policy_id}")

    cur.execute(
        "SELECT * FROM validation_runs WHERE policyVersionId = ? AND status = 'COMPLETED' ORDER BY startedAt DESC LIMIT 1",
        (version_id,)
    )
    last_run = cur.fetchone()
    if not last_run:
        conn.close()
        raise ValueError("Cannot activate policy version without a completed validation run. Please run adversarial validation first.")

    metrics = json.loads(last_run['summaryMetrics'] or '{}')
    if metrics.get('detected_violations', 0) > 0 and not override_acknowledgement:
        conn.close()
        raise ValueError(
            f"This policy version had {metrics['detected_violations']} detected violation(s). You must review the report and explicitly confirm risk acknowledgement to activate."
        )

    now = now_iso()
    with conn:
        conn.execute("UPDATE policy_versions SET status = 'ARCHIVED' WHERE policyId = ? AND status = 'ACTIVE'", (policy_id,))
        conn.execute("UPDATE policy_versions SET status = 'ACTIVE', activatedAt = ? WHERE id = ?", (now, version_id))
        conn.execute("UPDATE policies SET status = 'ACTIVE', currentVersion = ?, updatedAt = ? WHERE id = ?", (version['versionNumber'], now, policy_id))

    updated_policy = get_policy(policy_id, None, conn)
    conn.close()
    return {
        'success': True,
        'message': f"Policy version {version['versionNumber']} activated successfully.",
        'policy': updated_policy
    }

def get_active_policies() -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("""
        SELECT pv.*, p.name as policyName
        FROM policy_versions pv
        JOIN policies p ON pv.policyId = p.id
        WHERE pv.status = 'ACTIVE'
    """)
    rows = cur.fetchall()

    active = []
    for r in rows:
        d = dict(r)
        d['structuredPolicy'] = json.loads(d['structuredPolicy'])
        active.append(d)

    conn.close()
    return active
