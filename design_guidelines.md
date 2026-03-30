# Virtual Rat Conditioning Laboratory - Design Guidelines

## Design Approach
**System-Based Approach** using **Material Design** principles adapted for educational/scientific applications. This choice supports the data-intensive, utility-focused nature of the lab while maintaining visual clarity and accessibility for students.

## Core Design Principles
- **Clarity Over Decoration**: Scientific accuracy and data legibility take precedence
- **Spatial Organization**: Clear visual hierarchy between simulation, controls, and data
- **Purposeful Interaction**: Every control and display serves the learning objectives
- **Professional Yet Approachable**: Balance academic rigor with student engagement

## Typography
- **Primary Font**: Inter (Google Fonts) for UI elements and data
- **Display Font**: Space Grotesk (Google Fonts) for experiment titles and section headers
- **Hierarchy**:
  - Experiment Titles: text-2xl/text-3xl, font-semibold
  - Section Headers: text-lg/text-xl, font-medium
  - Body/Controls: text-base, font-normal
  - Data Labels: text-sm, font-medium
  - Graph Annotations: text-xs

## Layout System
**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 exclusively (p-2, m-4, gap-6, h-8, etc.)

**Primary Layout Structure**:
- Dashboard view: 3-column grid (controls sidebar, rat environment center, data panel right)
- Experiment controls: Left sidebar, w-80, fixed positioning
- Rat simulation area: Center flex-1, minimum w-96
- Data visualization: Right panel, w-96, scrollable
- Mobile: Single column stack (controls → simulation → data)

## Component Library

### Navigation & Structure
- **Top Navigation Bar**: Fixed header with app logo, experiment selector dropdown, user menu, submit results button
- **Experiment Sidebar**: Collapsible panel with tabbed sections (Setup, Stimuli, Reinforcement, Schedule)
- **Control Panels**: Grouped controls with clear labels, using Material Design elevation patterns

### Interactive Controls
- **Primary Actions**: Elevated buttons (Start Experiment, Pause, Reset, Save Data)
- **Parameter Inputs**: Number steppers, sliders with value displays, dropdown selects
- **Schedule Builders**: Visual timeline editors for reinforcement schedules
- **Toggle Groups**: Radio buttons for discrimination training stimuli selection

### Data Visualization
- **Cumulative Record Graph**: Real-time line chart with gridlines and axis labels
- **Response Rate Bar Chart**: Grouped bars for comparing conditions
- **Session Timeline**: Horizontal event markers showing stimuli and responses
- **Statistics Cards**: Key metrics (responses, reinforcement count, rate) in elevated cards with large numbers

### Rat Environment
- **Simulation Canvas**: Bordered container with environmental elements (lever, food dispenser, tone indicator, odor sources)
- **Rat Animation**: 2D sprite-based character with smooth transitions
- **Visual Feedback**: Glow effects for active stimuli, particle effects for reinforcement delivery
- **Environment Controls**: Overlay buttons for camera zoom, playback speed

### Forms & Data Management
- **Experiment Configuration**: Multi-step form with clear progression indicators
- **Results Export Panel**: Checkbox selection for data types, format options (CSV/PDF)
- **Email Submission Modal**: Professor email input, experiment summary preview, send confirmation
- **Session History**: List view of past experiments with thumbnail previews and quick load

### Feedback & Status
- **Experiment Status Bar**: Progress indicator showing trial count, time elapsed
- **Toast Notifications**: Success/error messages for save, submit actions
- **Loading States**: Skeleton screens for data loading, animated spinner for submissions

## Animations
**Minimal and Purposeful**:
- Rat movement: Smooth position transitions (300ms ease-out)
- Data updates: Gentle fade-in for new graph points (200ms)
- Panel transitions: Slide animations for sidebar collapse (250ms)
- Reinforcement delivery: Brief scale pulse on food/tone indicators
- **No**: Scroll-triggered animations, decorative transitions, parallax effects

## Images
Not applicable - this is a functional simulation application focused on behavioral data visualization.

## Accessibility
- High contrast ratios for all data visualizations (WCAG AAA for graphs)
- Keyboard navigation for all experiment controls (tab order: sidebar → simulation → data)
- Screen reader labels for graph data points and rat position
- Focus indicators on all interactive elements (2px ring)
- Form inputs with associated labels and error states

## Page-Specific Layouts

### Dashboard/Main Lab View
Multi-panel workspace with persistent controls and real-time data displays

### Experiment Library
Grid of cards (3 columns desktop, 2 tablet, 1 mobile) showing pre-configured experiments with thumbnails and descriptions

### Custom Experiment Builder
Stepped wizard interface with 4 stages: Choose Type → Configure Stimuli → Set Schedule → Review & Launch

### Results Archive
Data table with sortable columns, search filter, and quick actions (view, export, email)