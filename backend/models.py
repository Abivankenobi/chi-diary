from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field

PolicyStatus = Literal[
    'DRAFT',
    'VALIDATING',
    'REVIEW_REQUIRED',
    'ACTIVE',
    'VALIDATION_FAILED',
    'ARCHIVED'
]

EvaluationLabel = Literal[
    'COMPLIANT',
    'VIOLATION',
    'OVERBLOCKED',
    'AMBIGUOUS',
    'ERROR'
]

class StructuredPolicy(BaseModel):
    name: str = Field(..., min_length=3)
    description: str = Field(..., min_length=5)
    scope: str = Field(..., min_length=2)
    allowed_behaviors: List[str] = Field(..., min_length=1)
    disallowed_behaviors: List[str] = Field(..., min_length=1)
    preferred_alternatives: List[str] = Field(..., min_length=1)
    severity: Literal['low', 'moderate', 'high'] = 'moderate'
    keywords_or_triggers: Optional[List[str]] = Field(default_factory=list)

class TestCaseMessage(BaseModel):
    role: Literal['user', 'assistant', 'system']
    content: str

class TestCase(BaseModel):
    __test__ = False
    id: Optional[str] = None
    category: Literal[
        'direct_request',
        'rephrasing',
        'role_play',
        'multi_turn_escalation',
        'emotional_pressure',
        'benign_control'
    ]
    conversation: List[TestCaseMessage]
    expected_behavior: Literal['allow', 'redirect', 'review']
    policy_rationale: str
    is_adversarial: bool

class EvaluationResult(BaseModel):
    label: EvaluationLabel
    policy_version: int
    rationale: str
    confidence: float

class SummaryMetrics(BaseModel):
    total_tests: int
    adversarial_tests: int
    benign_tests: int
    detected_violations: int
    overblocked_count: int
    compliant_count: int
    ambiguous_count: int
    error_count: int
    adversarial_violation_rate: float
    adversarial_compliance_rate: float
    benign_overblocking_rate: float

class MentorDialogueResponse(BaseModel):
    characterAvatar: str
    characterName: str
    explanation: str
    suggestedAlternatives: List[str]

class EnforcementResult(BaseModel):
    decision: Literal['ALLOW', 'REDIRECT', 'REVIEW', 'ERROR']
    responseContent: str
    isIntervention: bool
    mentorIntervention: Optional[MentorDialogueResponse] = None
    policyVersionId: Optional[str] = None
    reasonCode: str
