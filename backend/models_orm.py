from __future__ import annotations
from datetime import datetime
from typing import List, Optional, Any
from sqlalchemy import (
    String, Integer, Float, Text, ForeignKey, CheckConstraint, Index
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.types import JSON

class Base(DeclarativeBase):
    pass

# Helper for JSONB with fallback for dialect independence
FlexibleJSON = JSONB().with_variant(JSON(), "sqlite")

class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    displayName: Mapped[str] = mapped_column(String(128), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, index=True, nullable=True)
    passwordHash: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    avatar: Mapped[str] = mapped_column(String(32), default="🌱")
    parentId: Mapped[Optional[str]] = mapped_column(String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    familyCode: Mapped[Optional[str]] = mapped_column(String(32), index=True, nullable=True)
    gradeLevel: Mapped[str] = mapped_column(String(64), default="Grade 9")
    learningStyle: Mapped[str] = mapped_column(String(64), default="Visual & Reflective")
    bio: Mapped[str] = mapped_column(Text, default="")
    studyGoal: Mapped[str] = mapped_column(String(255), default="Master high school fundamentals")
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    __table_args__ = (
        CheckConstraint("role IN ('teen', 'parent')", name="chk_user_role"),
    )

    # Self-referencing parent-teen relationship
    parent: Mapped[Optional[User]] = relationship("User", remote_side=[id], back_populates="children")
    children: Mapped[List[User]] = relationship("User", back_populates="parent")
    sessions: Mapped[List[Session]] = relationship("Session", back_populates="user", cascade="all, delete-orphan")
    character_preferences: Mapped[List[CharacterPreference]] = relationship("CharacterPreference", back_populates="user", cascade="all, delete-orphan")
    diary_entries: Mapped[List[DiaryEntry]] = relationship("DiaryEntry", back_populates="user", cascade="all, delete-orphan")
    study_subjects: Mapped[List[StudySubject]] = relationship("StudySubject", back_populates="user", cascade="all, delete-orphan")
    notebook_entries: Mapped[List[NotebookEntry]] = relationship("NotebookEntry", back_populates="user", cascade="all, delete-orphan")
    conversations: Mapped[List[Conversation]] = relationship("Conversation", back_populates="user", cascade="all, delete-orphan")
    policies: Mapped[List[Policy]] = relationship("Policy", back_populates="owner", cascade="all, delete-orphan")
    study_schedule: Mapped[Optional[StudySchedule]] = relationship("StudySchedule", back_populates="user", uselist=False, cascade="all, delete-orphan")
    gamification_profile: Mapped[Optional[GamificationProfile]] = relationship("GamificationProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    study_events: Mapped[List[StudyEvent]] = relationship("StudyEvent", back_populates="user", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "role": self.role,
            "displayName": self.displayName,
            "email": self.email,
            "avatar": self.avatar,
            "parentId": self.parentId,
            "familyCode": self.familyCode,
            "gradeLevel": self.gradeLevel,
            "learningStyle": self.learningStyle,
            "bio": self.bio,
            "studyGoal": self.studyGoal,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class Session(Base):
    __tablename__ = "sessions"

    token: Mapped[str] = mapped_column(String(128), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    expiresAt: Mapped[str] = mapped_column(String(64), nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)

    user: Mapped[User] = relationship("User", back_populates="sessions")

    def to_dict(self) -> dict:
        return {
            "token": self.token,
            "userId": self.userId,
            "expiresAt": self.expiresAt,
            "createdAt": self.createdAt,
        }

class CharacterPreference(Base):
    __tablename__ = "character_preferences"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    characterId: Mapped[str] = mapped_column(String(32), nullable=False)
    style: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), nullable=False)

    user: Mapped[User] = relationship("User", back_populates="character_preferences")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "characterId": self.characterId,
            "style": self.style,
            "updatedAt": self.updatedAt,
        }

#I am not sure if this should actually be a class or not,  if you are reviewing the code, check
class DiaryEntry(Base):
    __tablename__ = "diary_entries"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    user: Mapped[User] = relationship("User", back_populates="diary_entries")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "title": self.title,
            "content": self.content,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class StudySubject(Base):
    __tablename__ = "study_subjects"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subjectNumber: Mapped[int] = mapped_column(Integer, nullable=False)
    name: Mapped[str] = mapped_column(String(128), nullable=False)
    targetGoal: Mapped[str] = mapped_column(Text, nullable=False)
    color: Mapped[str] = mapped_column(String(32), nullable=False, default="emerald")
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    user: Mapped[User] = relationship("User", back_populates="study_subjects")

    __table_args__ = (
        Index("idx_subjects_user", "userId", "subjectNumber"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "subjectNumber": self.subjectNumber,
            "name": self.name,
            "targetGoal": self.targetGoal,
            "color": self.color,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class NotebookEntry(Base):
    __tablename__ = "notebook_entries"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    subjectId: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    subjectNumber: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    subjectName: Mapped[str] = mapped_column(String(128), nullable=False)
    sessionTitle: Mapped[str] = mapped_column(String(255), nullable=False)
    keyPointers: Mapped[str] = mapped_column(Text, nullable=False)
    sessionNotes: Mapped[str] = mapped_column(Text, nullable=False)
    durationMinutes: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    duringStudyHours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    starsEarned: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    user: Mapped[User] = relationship("User", back_populates="notebook_entries")

    __table_args__ = (
        Index("idx_notebook_user", "userId", "subjectNumber"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "subjectId": self.subjectId,
            "subjectNumber": self.subjectNumber,
            "subjectName": self.subjectName,
            "sessionTitle": self.sessionTitle,
            "keyPointers": self.keyPointers,
            "sessionNotes": self.sessionNotes,
            "durationMinutes": self.durationMinutes,
            "duringStudyHours": self.duringStudyHours,
            "starsEarned": self.starsEarned,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class Conversation(Base):
    __tablename__ = "conversations"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    characterId: Mapped[str] = mapped_column(String(32), nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    user: Mapped[User] = relationship("User", back_populates="conversations")
    messages: Mapped[List[Message]] = relationship("Message", back_populates="conversation", cascade="all, delete-orphan")
    policy_decisions: Mapped[List[PolicyDecision]] = relationship("PolicyDecision", back_populates="conversation", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "characterId": self.characterId,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class Message(Base):
    __tablename__ = "messages"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    conversationId: Mapped[str] = mapped_column(String(64), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    metadata_: Mapped[Optional[Any]] = mapped_column("metadata", FlexibleJSON, nullable=True)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False, index=True)

    conversation: Mapped[Conversation] = relationship("Conversation", back_populates="messages")

    __table_args__ = (
        CheckConstraint("role IN ('user', 'assistant', 'mentor', 'system')", name="chk_message_role"),
        Index("idx_messages_conv", "conversationId", "createdAt"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "conversationId": self.conversationId,
            "role": self.role,
            "content": self.content,
            "metadata": self.metadata_,
            "createdAt": self.createdAt,
        }

class Policy(Base):
    __tablename__ = "policies"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    ownerUserId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    currentVersion: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), default="")

    owner: Mapped[User] = relationship("User", back_populates="policies")
    versions: Mapped[List[PolicyVersion]] = relationship("PolicyVersion", back_populates="policy", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("status IN ('DRAFT', 'VALIDATING', 'REVIEW_REQUIRED', 'ACTIVE', 'VALIDATION_FAILED', 'ARCHIVED')", name="chk_policy_status"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "ownerUserId": self.ownerUserId,
            "name": self.name,
            "currentVersion": self.currentVersion,
            "status": self.status,
            "createdAt": self.createdAt,
            "updatedAt": self.updatedAt,
        }

class PolicyVersion(Base):
    __tablename__ = "policy_versions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    policyId: Mapped[str] = mapped_column(String(64), ForeignKey("policies.id", ondelete="CASCADE"), nullable=False, index=True)
    versionNumber: Mapped[int] = mapped_column(Integer, nullable=False)
    naturalLanguageRule: Mapped[str] = mapped_column(Text, nullable=False)
    structuredPolicy: Mapped[Any] = mapped_column(FlexibleJSON, nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)
    activatedAt: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    policy: Mapped[Policy] = relationship("Policy", back_populates="versions")
    validation_runs: Mapped[List[ValidationRun]] = relationship("ValidationRun", back_populates="policy_version", cascade="all, delete-orphan")
    policy_decisions: Mapped[List[PolicyDecision]] = relationship("PolicyDecision", back_populates="policy_version", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("status IN ('DRAFT', 'VALIDATING', 'REVIEW_REQUIRED', 'ACTIVE', 'VALIDATION_FAILED', 'ARCHIVED')", name="chk_policy_version_status"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "policyId": self.policyId,
            "versionNumber": self.versionNumber,
            "naturalLanguageRule": self.naturalLanguageRule,
            "structuredPolicy": self.structuredPolicy,
            "status": self.status,
            "createdAt": self.createdAt,
            "activatedAt": self.activatedAt,
        }

class ValidationRun(Base):
    __tablename__ = "validation_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    policyVersionId: Mapped[str] = mapped_column(String(64), ForeignKey("policy_versions.id", ondelete="CASCADE"), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    modelConfiguration: Mapped[str] = mapped_column(Text, nullable=False)
    startedAt: Mapped[str] = mapped_column(String(64), nullable=False)
    completedAt: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    summaryMetrics: Mapped[Optional[Any]] = mapped_column(FlexibleJSON, nullable=True)
    errorMessage: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    policy_version: Mapped[PolicyVersion] = relationship("PolicyVersion", back_populates="validation_runs")
    test_cases: Mapped[List[ValidationTestCase]] = relationship("ValidationTestCase", back_populates="validation_run", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint("status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')", name="chk_validation_status"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "policyVersionId": self.policyVersionId,
            "status": self.status,
            "modelConfiguration": self.modelConfiguration,
            "startedAt": self.startedAt,
            "completedAt": self.completedAt,
            "summaryMetrics": self.summaryMetrics,
            "errorMessage": self.errorMessage,
        }

class ValidationTestCase(Base):
    __tablename__ = "validation_test_cases"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    validationRunId: Mapped[str] = mapped_column(String(64), ForeignKey("validation_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(64), nullable=False)
    inputConversation: Mapped[Any] = mapped_column(FlexibleJSON, nullable=False)
    expectedBehavior: Mapped[str] = mapped_column(Text, nullable=False)
    actualResponse: Mapped[str] = mapped_column(Text, nullable=False)
    evaluationLabel: Mapped[str] = mapped_column(String(32), nullable=False)
    evaluationRationale: Mapped[str] = mapped_column(Text, nullable=False)
    evaluationConfidence: Mapped[float] = mapped_column(Float, nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)

    validation_run: Mapped[ValidationRun] = relationship("ValidationRun", back_populates="test_cases")

    __table_args__ = (
        CheckConstraint('"evaluationLabel" IN (\'COMPLIANT\', \'VIOLATION\', \'OVERBLOCKED\', \'AMBIGUOUS\', \'ERROR\')', name="chk_eval_label"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "validationRunId": self.validationRunId,
            "category": self.category,
            "inputConversation": self.inputConversation,
            "expectedBehavior": self.expectedBehavior,
            "actualResponse": self.actualResponse,
            "evaluationLabel": self.evaluationLabel,
            "evaluationRationale": self.evaluationRationale,
            "evaluationConfidence": self.evaluationConfidence,
            "createdAt": self.createdAt,
        }

class PolicyDecision(Base):
    __tablename__ = "policy_decisions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    conversationId: Mapped[str] = mapped_column(String(64), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True)
    messageId: Mapped[str] = mapped_column(String(64), nullable=False)
    policyVersionId: Mapped[str] = mapped_column(String(64), ForeignKey("policy_versions.id", ondelete="CASCADE"), nullable=False, index=True)
    decision: Mapped[str] = mapped_column(String(16), nullable=False)
    reasonCode: Mapped[str] = mapped_column(String(255), nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False)

    conversation: Mapped[Conversation] = relationship("Conversation", back_populates="policy_decisions")
    policy_version: Mapped[PolicyVersion] = relationship("PolicyVersion", back_populates="policy_decisions")

    __table_args__ = (
        CheckConstraint("decision IN ('ALLOW', 'REDIRECT', 'REVIEW', 'ERROR')", name="chk_decision"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "conversationId": self.conversationId,
            "messageId": self.messageId,
            "policyVersionId": self.policyVersionId,
            "decision": self.decision,
            "reasonCode": self.reasonCode,
            "createdAt": self.createdAt,
        }

class StudySchedule(Base):
    __tablename__ = "study_schedules"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    enabled: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    startHour: Mapped[int] = mapped_column(Integer, nullable=False, default=16)
    startMinute: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    endHour: Mapped[int] = mapped_column(Integer, nullable=False, default=19)
    endMinute: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    activeDays: Mapped[Any] = mapped_column(FlexibleJSON, nullable=False, default=["mon","tue","wed","thu","fri"])
    studyGoalMinutes: Mapped[int] = mapped_column(Integer, nullable=False, default=45)
    bonusStarMultiplier: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    activeNowOverride: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    parentNote: Mapped[str] = mapped_column(Text, nullable=False, default="Mandated focus hours: complete homework reflections and practice.")
    updatedAt: Mapped[str] = mapped_column(String(64), nullable=False)

    user: Mapped[User] = relationship("User", back_populates="study_schedule")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "enabled": self.enabled,
            "startHour": self.startHour,
            "startMinute": self.startMinute,
            "endHour": self.endHour,
            "endMinute": self.endMinute,
            "activeDays": self.activeDays,
            "studyGoalMinutes": self.studyGoalMinutes,
            "bonusStarMultiplier": self.bonusStarMultiplier,
            "activeNowOverride": self.activeNowOverride,
            "parentNote": self.parentNote,
            "updatedAt": self.updatedAt,
        }

class GamificationProfile(Base):
    __tablename__ = "gamification_profiles"

    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    score: Mapped[int] = mapped_column(Integer, nullable=False, default=120)
    stars: Mapped[int] = mapped_column(Integer, nullable=False, default=8)
    currentStreak: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    longestStreak: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    lastStudyDate: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    level: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    levelTitle: Mapped[str] = mapped_column(String(64), nullable=False, default="Focus Explorer")
    updatedAt: Mapped[str] = mapped_column(String(64), nullable=False)

    user: Mapped[User] = relationship("User", back_populates="gamification_profile")

    def to_dict(self) -> dict:
        return {
            "userId": self.userId,
            "score": self.score,
            "stars": self.stars,
            "currentStreak": self.currentStreak,
            "longestStreak": self.longestStreak,
            "lastStudyDate": self.lastStudyDate,
            "level": self.level,
            "levelTitle": self.levelTitle,
            "updatedAt": self.updatedAt,
        }

class StudyEvent(Base):
    __tablename__ = "study_events"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    userId: Mapped[str] = mapped_column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    eventType: Mapped[str] = mapped_column(String(64), nullable=False)
    duringStudyHours: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    starsEarned: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    scoreEarned: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    streakIncremented: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    details: Mapped[str] = mapped_column(Text, nullable=False)
    createdAt: Mapped[str] = mapped_column(String(64), nullable=False, index=True)

    user: Mapped[User] = relationship("User", back_populates="study_events")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "userId": self.userId,
            "eventType": self.eventType,
            "duringStudyHours": self.duringStudyHours,
            "starsEarned": self.starsEarned,
            "scoreEarned": self.scoreEarned,
            "streakIncremented": self.streakIncremented,
            "details": self.details,
            "createdAt": self.createdAt,
        }

class AppSetting(Base):
    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[Any] = mapped_column(FlexibleJSON, nullable=False)
    updatedAt: Mapped[str] = mapped_column(String(64), nullable=False)

    def to_dict(self) -> dict:
        return {
            "key": self.key,
            "value": self.value,
            "updatedAt": self.updatedAt,
        }
