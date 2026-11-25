# Teen Study Quest — Complete UI & Feature Design Specification

This document provides a comprehensive, element-by-element architectural and visual breakdown of the Teen Study Quest portal (`/teen`). It is intended as the primary baseline for the design and engineering teams to plan and execute the unified experience overhaul.

---

## 1. Executive Summary & Design Critique

### Core Issues with Current Architecture:
1. **Fragmented Mental Models**: Study activities are partitioned across 5 distinct tabs (**Learn**, **Practice**, **Notebook**, **Companion**, **Progress**) without a clear end-to-end user journey. A student must jump across multiple tabs to study a single topic.
2. **Competing & Disconnected Selectors**: Course switching was historically scattered—Learn had subject pills, Practice had independent buttons, and Notebook had a separate 6-chip carousel.
3. **Scattered Gamification Metrics**: Points and achievements were displayed in multiple conflicting widgets (XP bar on Learn, level card on Progress, star popups in Notebook), obscuring the difference between **Global Student Effort** and **Course-Specific Mastery**.
4. **Isolated Companion**: The AI Companion is locked inside its own isolated tab instead of acting as a persistent co-pilot accessible during learning, practice, or note-taking.

---

## 2. Global Navigation Shell

### Desktop Left Sidebar (`TeenSidebar.tsx`)
- **Width**: 256px on XL screens (`≥1280px`), collapses to an 80px icon rail on large screens (`1024px–1279px`).
- **Positioning**: Sticky sidebar below the primary header.
- **Header Label**: `Study Quest Menu` in bold uppercase text.
- **Active State**: Forest green background (`bg-[#DCFCE7]`), dark green text (`text-[#166534]`), green border (`border-[#15803D]`).

### Mobile Bottom Navigation (`TeenBottomNav.tsx`)
- **Height**: 64px fixed bar at the bottom with safe-area padding.
- **Behavior**: Hidden on desktop screens (`≥1024px`), provides quick thumb navigation across all 5 sections.

### The 5 Navigation Tabs:
| Tab Name | Icon | Purpose |
| :--- | :--- | :--- |
| **Learn** | `BookOpen` | Curriculum skill tree, progression pathway, and daily quests |
| **Practice** | `Lightbulb` | 3-Layer Hint Scaffold and source-grounded knowledge checks |
| **Notebook** | `FileText` | Permanent session memory archive, quick revision, and AI bullet extraction |
| **Companion** | `MessageSquare`| Persona selection and bounded, safe AI mentor chat |
| **Progress** | `Trophy` | Total student XP, study streaks, stars, and Course Mastery Matrix |

---

## 3. Section 1: The "Learn" View (`currentView === 'learn'`)

The default landing dashboard providing daily direction, study schedule context, and visual curriculum progression.

```
┌────────────────────────────────────────────────────────────────────────┐
│  🔔 Proactive Ramp-Down Banner: "Revision Reminder (Day 3, 60% freq)"  │
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│  ⚡ Mandated Study Hours Banner: "Mandated Study Window in Progress"   │
│  "Study hard and stay focused!"  • [Claim Focus Study Block (+4⭐)]    │
└────────────────────────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────────────────────────┐
│  [Maths] [Science] [History] [English] [Biology] [Computer Science]    │
├──────────────────────────────────┬─────────────────────────────────────┤
│  LEFT COLUMN: Skill Tree         │  RIGHT COLUMN: Quests & XP          │
│  ┌─────────────────────────────┐ │  ┌────────────────────────────────┐ │
│  │ Unit: Quadratic Equations   │ │  │ Total Student XP: 860 XP       │ │
│  │ Unlocked by Mastery (≥80%)  │ │  │ [===============>     ] 1000XP │ │
│  └─────────────────────────────┘ │  └────────────────────────────────┘ │
│                ( ) Chapter 1: ✓  │  ┌────────────────────────────────┐ │
│                 \                │  │ Today's Quests:                │ │
│                 ( ) Chapter 2: ✓ │  │ • Complete 1 Quiz (+30 XP) [x] │ │
│                 /                │  │ • Log 25m Focus Block      [ ] │ │
│                (●) Chapter 3: 85%│  └────────────────────────────────┘ │
│                 \                │  ┌────────────────┬───────────────┐ │
│                 ( ) Chapter 4: 🔒│  │ Recent Badge:  │ Weekly Streak:│ │
│                                  │  │ 🧠 Algebra Pro │ [M][T][W]...  │ │
│                                  │  └────────────────┴───────────────┘ │
└──────────────────────────────────┴─────────────────────────────────────┘
```

### Detailed Elements:

#### A. Proactive Ramp-Down Banner (`ProbabilisticPromptBanner.tsx`)
- **Visual Design**: Warm amber background (`#FEF3C7`), gold sparkle icon, and pill badge.
- **Functionality**: Uses a probabilistic forgetting curve. Calculates the decay interval since the teen last revised and dynamically renders a spaced-repetition prompt without spamming them every single day.
- **Actions**:
  - `Review Now`: Confirms prompt interaction and triggers the revision review workflow.
  - `✕ (Dismiss)`: Dismisses the prompt and recalibrates the AI model to lower delivery probability.

#### B. Mandated Study Hours Hero Banner (`StudyGamificationHUD.tsx`)
- **Visual Design**: Green container during active study hours (`#DCFCE7`); neutral stone container during off-hours.
- **Functionality**:
  - Reflects the parent's configured schedule (e.g., `4:00 PM – 7:00 PM`).
  - Displays the parent's custom motivational note (e.g., *"Focus on Maths and History today!"*).
  - Highlights active star multiplier (e.g., `2x Stars Active`).
- **Actions**:
  - `Claim Focus Study Block`: Records a 25-minute Pomodoro study block, awarding bonus stars and XP.

#### C. Subject Pathway Selector (`LearningJourneyCard.tsx`)
- **Visual Design**: Horizontal scrolling row of 6 course pills.
- **Functionality**: Switches the active curriculum pathway. Re-renders the theme colors and loads the corresponding 5 chapters for that subject.

#### D. The Learning Tree / Progression Zigzag (`LearningJourneyCard.tsx`)
- **Visual Design**: 5 circular nodes arranged in an alternating zigzag connected by a central vertical track.
- **Node Proficiency States**:
  1. **Mastered Node**: Green background (`#15803D`), checkmark icon, and `✓ Mastered (X%)` badge. Requires $\ge 80\%$ demonstrated accuracy across $\ge 2$ quiz attempts.
  2. **Active / In Progress Node**: Pulsing theme-colored outline ring with `Proficient (X%)` or `In Progress (X%)` badge.
  3. **Locked Node**: Gray background (`#F3F4F6`), padlock icon, and `Locked` badge. Prerequisites must be mastered to unlock.
- **Core Educational Rule**: Advancement is gated by **demonstrated accuracy**, never by points or time spent alone.

#### E. Gamification & Missions Panel (Right Column)
- **Total Student XP Meter**: Shows cumulative points across all subjects and a progress bar toward the next level milestone.
- **Today's Quests**: 3 daily micro-missions with `+XP` reward badges and completion checkboxes.
- **Recent Achievement Card**: Displays the student's latest unlocked capability badge (icon, title, and unlock criteria).
- **Weekly Consistency Tracker**: 7-day circular dot indicators (`M`, `T`, `W`, `Th`, `F`, `Sa`, `Su`) reflecting daily activity.

---

## 4. Section 2: The "Practice" View (`currentView === 'practice'`)

The active problem-solving workbench, equipped with a 3-tier scaffolding engine and a source-grounded quiz verification widget.

```
┌────────────────────────────────────────────────────────────────────────┐
│  PRACTICE TOOL 1: 3-Layer Hint Scaffold                                │
│  [Help That Builds Confidence]                                         │
│  Subject: [Maths] [Physics] [History] [English] [Biology] [CS]         │
│  [ Try another problem or concept...                     ] [Generate]  │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Layer 1: Nudge 💡    "A small push in the right direction"       │  │
│  │ Example: Factorise x² + 5x + 6                                   │  │
│  │ Hint: Think of two numbers that multiply to 6 and add to 5.      │  │
│  │ ✓ Builds confidence: Encourages independent thinking             │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Layer 2: Guided Step 👣  "A clear intermediate step"             │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Layer 3: Complete Walkthrough 📖 "Full solution"                 │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  [ I Solved It Independently! (+25 XP) ]                               │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│  PRACTICE TOOL 2: Source-Linked Knowledge Check                        │
│  [Source-Linked Knowledge Check]          [History & Social Studies]   │
│  Consult Your Source: Primary Source Analysis     [New Question 🔄]    │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Required Study Reference: Chapter 4 of Western Civilization      │  │
│  │ Omitted detail: The distinction between intent and censorship    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│  Question: When analyzing a 1914 wartime newspaper report, what is  │  │
│  the most critical limitation a historian must account for?         │  │
│  ( ) Choice A: Author's physical location                           │  │
│  (●) Choice B: Government press censorship and wartime propaganda   │  │
│  ( ) Choice C: Lack of printing press technology                    │  │
│  ( ) Choice D: Translation errors                                   │  │
│  [ Submit Answer & Verify Source ]                                     │
└────────────────────────────────────────────────────────────────────────┘
```

### Detailed Elements:

#### A. 3-Layer Hint System (`ScaffoldHintSystem.tsx`)
- **Educational Philosophy**: Cognitive scaffolding that builds problem-solving grit without spoon-feeding answers.
- **Elements**:
  - **Subject Selector Pills**: Seamlessly switches hint sets across all 6 core subjects.
  - **Custom Problem Input Bar**: Accepts any problem statement or equation from homework to generate custom hints via the LLM.
  - **The 3 Hint Tiers (Interactive Card Stack)**:
    - **Layer 1: The Nudge (Lightbulb Icon)**: A minimal question or pattern prompt to orient the student's thinking.
    - **Layer 2: Guided Step (Footprints Icon)**: The immediate next intermediate calculation or step.
    - **Layer 3: Complete Walkthrough (Book Icon)**: Step-by-step verified solution path.
  - **Action Button (`I Solved It Independently!`)**: Awards +25 XP and tracks whether the student required Layer 1, 2, or 3 in the telemetry table.

#### B. Source-Linked Knowledge Check (`SourceQuizWidget.tsx`)
- **Educational Philosophy**: Active recall anchored to verified textbook and curriculum sources to eliminate hallucinations.
- **Elements**:
  - **Header & Dynamic Course Badge**: Synchronized with the active course; includes a `New Question` generator button.
  - **Required Study Reference Box**:
    - Displays the exact textbook chapter, title, and section.
    - Highlights the **omitted detail** that the student is expected to look up in their notes before answering.
  - **4 Selectable Choice Cards**: Interactive radio options that provide instant visual selection states.
  - **Submit Button (`Submit Answer & Verify Source`)**:
    - Scores the answer and displays an explanation card.
    - Dynamically recalculates the chapter's demonstrated accuracy in the database.
    - If accuracy $\ge 80\%$ with $\ge 2$ attempts, displays a milestone celebration card, awards +50 XP bonus, and unlocks the next chapter on the Learn tree.

---

## 5. Section 3: The "Notebook" View (`currentView === 'notebook'`)

The student's permanent memory bank for logging study blocks, running quick warm-ups, and retaining key takeaways across sessions.

```
┌────────────────────────────────────────────────────────────────────────┐
│  Select Study Subject:                                                 │
│  [Subj 1: Maths] [Subj 2: Science] [Subj 3: History] ...               │
│  Mathematics Focus: Quadratic Equations & Polynomials                  │
├──────────────────────────────────┬─────────────────────────────────────┤
│  LEFT COLUMN: Running Archive    │  RIGHT COLUMN: Revision & Logger    │
│  ┌─────────────────────────────┐ │  ┌────────────────────────────────┐ │
│  │ Running Notebook (6 Sessions│ │  │ ⚡ Quick Revision Warm-Up       │ │
│  │ Filter: [All] [1] [2] [3]...│ │  │ Last Session: Factorisation    │ │
│  │                             │ │  │ • Look for common factors      │ │
│  │ ┌─────────────────────────┐ │ │  │ • Check discriminant sign      │ │
│  │ │ Subj 1: Quadratic Eq.   │ │ │  │ [Discuss Warm-Up in Chat 💬]   │ │
│  │ │ 25m • Nov 24 • +2⭐     │ │ │  └────────────────────────────────┘ │
│  │ │ Key Pointers:           │ │ │  ┌────────────────────────────────┐ │
│  │ │ • Roots require b²-4ac  │ │ │  │ Log New Study Session          │ │
│  │ │ [Discuss with AI 💬]    │ │ │  │ Session Title: [              ]│ │
│  │ └─────────────────────────┘ │ │  │ Notes:                         │ │
│  └─────────────────────────────┘ │  │ [                            ] │ │
│                                  │  │ [✨ Auto-Extract Pointers (AI)] │ │
│                                  │  │ Duration: [15m][25m][45m][60m] │ │
│                                  │  │ [ Save to Running Notebook ]   │ │
│                                  │  └────────────────────────────────┘ │
└──────────────────────────────────┴─────────────────────────────────────┘
```

### Detailed Elements:

#### A. Top Subject Selector Chips
- Displays 6 parent-configured subjects with custom accent dots, subject numbers (1–6), and current syllabus goals.

#### B. Left Column: Running Notebook Archive
- **Filter Bar**: Quick filter pills (`All`, `Subj 1` through `Subj 6`).
- **Session Log Cards**:
  - Displays session title, subject badge, time spent, date, and stars earned (`+2 ⭐`).
  - Study Hours tag (`⚡ 2x Study Hours`) if logged during a scheduled block.
  - Bulleted **Key Pointers** synthesized from the session.
  - **"Discuss this session with AI Companion" Button**: Direct shortcut that prefills the Companion chat with the session's notes.

#### C. Right Column: Quick Revision Warm-Up Drawer
- Automatically retrieves key pointers from the student's *most recent session* for the active subject.
- **"Quick Warm-Up / Recall Quiz" Button**: Injects the pointers into the Companion chat and requests: *"Ask me 1 or 2 quick revision recall questions before we begin."*

#### D. Right Column: Session Log Form
- **Session Title & Notes Textarea**: Input fields for notes and reflections.
- **"Auto-Extract Key Pointers with AI" Button**: Calls the backend LLM to distill unstructured notes into 2–4 concise bulleted pointers.
- **Key Pointers Tag Editor**: Allows manual adding and deleting of bullet points.
- **Duration Chips**: Quick select for `15m`, `25m`, `45m`, or `60m`.
- **"Save to Running Notebook" Button**: Persists the session, triggers the reward modal, and awards stars.

---

## 6. Section 4: The "Companion" View (`currentView === 'companion'`)

The safe AI mentoring environment. Bound by strict family-configured guardrails, the companion encourages critical thinking without solving homework outright.

```
┌────────────────────────────────────────────────────────────────────────┐
│  Choose Your AI Companion:                                             │
│  ┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────┐ │
│  │ 🌿 Moss (Active)      │ │ ⚡ Nova               │ │ 🤖 Pip        │ │
│  │ Calm, grounded guide  │ │ Energetic, analytical │ │ Playful & fun │ │
│  │ [✓ Active]            │ │ [Select]              │ │ [Select]      │ │
│  └───────────────────────┘ └───────────────────────┘ └───────────────┘ │
├────────────────────────────────────────────────────────────────────────┤
│  Chatting with Moss 🌿                                      [Refresh 🔄]│
│  ────────────────────────────────────────────────────────────────────  │
│  [🌿 Moss]: Hey there! What are we exploring today?                    │
│                                                                        │
│  [Teen]: Can you help me understand momentum in Physics?               │
│                                                                        │
│  [🌿 Moss]: Think of momentum as 'mass in motion'. If a shopping cart  │
│  is full vs empty, which takes more effort to stop?                    │
│                                                                        │
│  [Prompt Suggestions: "Explain physics" • "Reflect on school stress"]  │
│  ┌──────────────────────────────────────────────────────────┬────────┐ │
│  │ Type a message or ask for help with a concept...         │ [Send] │ │
│  └──────────────────────────────────────────────────────────┴────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### Detailed Elements:

#### A. Character Selector (`CharacterSelector.tsx`)
- Provides 3 distinctive companion personas tailored to teen learning styles:
  1. **Moss 🌿**: Calm, grounded, empathetic guide. Focuses on mindfulness and stress reduction.
  2. **Nova ⚡**: Energetic, analytical, curious coach. Focuses on deep conceptual exploration.
  3. **Pip 🤖**: Playful, concise, encouraging friend. Focuses on quick drills and motivation.
- Selection updates user preferences and changes companion behavior across the app.

#### B. Conversational Feed (`ChatPanel.tsx`)
- **Header**: Active companion avatar, style tagline, and chat reset button.
- **Message List**: User bubbles, companion bubbles, and timestamp tags.
- **Mentor Intervention Modal (`MentorDialog.tsx`)**:
  - **Family Safety Guardrail**: If a student attempts to bypass assignments, generate whole essays, or discuss inappropriate topics, the AI switches to a structured **Mentor Mode** card.
  - Presents constructive alternatives (*e.g., "I cannot write this essay for you, but I can help you brainstorm an outline."*).
- **Context Injection**: Seamlessly receives notebook text and warm-up prompts passed from other tabs.
- **Composer**: Text input bar with prompt recommendation chips.

---

## 7. Section 5: The "Progress" View (`currentView === 'progress'`)

The student's holistic performance report, combining overall habit metrics with granular course-by-course mastery.

```
┌────────────────────────────────────────────────────────────────────────┐
│  Progress & Achievements                                               │
│  Track your study streaks, star multipliers, and course milestones.    │
├───────────────────┬─────────────────────────┬──────────────────────────┤
│  🔥 STUDY STREAK  │  ⭐ STARS COLLECTED     │  🏆 TOTAL STUDENT XP     │
│  3 days           │  8 ⭐                   │  Level 4 • Master Learner│
│  Best: 5 days     │  Earn 2x during hours   │  860 XP Overall          │
│                   │                         │  [===========>   ] 1000XP│
├───────────────────┴─────────────────────────┴──────────────────────────┤
│  Subject Mastery Matrix (6 Core Courses)                               │
│  ┌─────────────────────────┐ ┌─────────────────────────┐ ┌───────────┐ │
│  │ 📐 Mathematics     40%  │ │ ⚡ Science & Physics 40%│ │ 🏛️ History│ │
│  │ [=====>               ] │ │ [=====>               ] │ │ ...       │ │
│  │ Mastered: 2 of 5 Chaps  │ │ Mastered: 2 of 5 Chaps  │ │           │ │
│  │ Avg. Accuracy: 85%      │ │ Avg. Accuracy: 85%      │ │           │ │
│  │ Current: Ch 3 Quadratic │ │ Current: Ch 3 Energy    │ │           │ │
│  │ [Practice Maths →]      │ │ [Practice Physics →]    │ │           │ │
│  └─────────────────────────┘ └─────────────────────────┘ └───────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

### Detailed Elements:

#### A. Top Stat Cards (Global Student Metrics)
1. **Daily Study Streak (Orange Card)**:
   - Evaluates consecutive days of study across any subject.
   - Shows current streak count and personal best.
2. **Stars Collected (Gold Card)**:
   - Displays the student's reward token balance.
   - Shows reminder of active 2x study window multiplier.
3. **Total Student XP (Green Card)**:
   - Trophy icon, level number, and rank title (e.g., `Level 4 • Master Learner`).
   - Labeled **"Total Student XP (All Subjects)"** to clarify student-wide scope.
   - Visual progress bar toward next level threshold.

#### B. Subject Mastery Matrix (`SubjectProgressMatrix.tsx`)
- **6-Course Responsive Grid**: Mathematics, Science & Physics, History & Social Studies, English Literature, Biology & Life Sciences, Computer Science.
- **Metrics Computed Per Subject**:
  - Subject theme accent color and icon.
  - Percentage completion pill and visual progress bar.
  - Chapter completion fraction (e.g., `2 of 5 Chapters Mastered`).
  - Demonstrated accuracy percentage across quiz attempts (e.g., `Avg. Accuracy: 85%`).
  - Active chapter order and title (e.g., `Ch 3: Quadratic Equations`).
  - **"Practice [Course] →" CTA Button**: A direct action button that switches to the Practice tab with that course pre-selected.

---

## 8. Strategic Recommendations for the Design Team's Overhaul

To resolve the scattered feel and create a cohesive, world-class learning studio, the design team should focus on four key architectural shifts:

### 1. Introduce an Omnipresent "Active Course Bar"
- Replace disparate subject switchers on each tab with a single persistent course selector in the top header.
- The student is always in a clear course context: *"Currently studying: Mathematics"*.

### 2. Merge "Learn" and "Practice" into a Unified "Study Studio"
- Rather than navigating across separate tabs, clicking a chapter node on the progression tree should open a right-hand workspace drawer containing the **3-Layer Hints** and **Source Quiz** for that specific chapter.
- Closes the loop: **Learn Concept $\rightarrow$ Practice with Hints $\rightarrow$ Verify with Quiz $\rightarrow$ Chapter Mastered!**

### 3. Transform the Companion into a Floating / Docked Co-Pilot
- Instead of living in a separate full-page tab, make the AI Companion a collapsible side dock or floating panel.
- This allows students to ask the companion questions while reading hints, attempting quizzes, or typing notebook reflections without leaving their work.

### 4. Normalize Design Tokens & Visual Hierarchy
- Standardize card borders to clean 1px or 2px neutral borders with high-contrast badge accents.
- Establish a uniform button color system:
  - **Primary Action (Green `#15803D`)**: Submit, Save, Confirm.
  - **Learning Action (Blue `#2563EB`)**: Hints, Quizzes, Practice.
  - **Reward / Gamification (Amber `#D97706`)**: Stars, Claim Bonus.
