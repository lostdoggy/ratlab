# Virtual Rat Laboratory

An interactive web-based simulation for teaching behavioral psychology and conditioning principles.

## Overview

The Virtual Rat Laboratory is a comprehensive educational tool designed to replace traditional rat lab experiments with an interactive digital simulation. It enables students to learn classical and operant conditioning principles through hands-on experiments with a virtual rat.

## Features

### Pre-Configured Experiments (10 Lab Modules)
1. **Classical Conditioning**: Tone-food pairing experiments
2. **Fixed Ratio (FR)**: Operant conditioning with fixed ratio schedules
3. **Variable Ratio (VR)**: Operant conditioning with variable ratio schedules
4. **Fixed Interval (FI)**: Time-based reinforcement schedules
5. **Variable Interval (VI)**: Variable time-based reinforcement
6. **Extinction**: Cessation of reinforcement and behavior decline
7. **Spontaneous Recovery**: Return of extinguished behavior
8. **Stimulus Discrimination**: Training selective responses to specific stimuli
9. **Behavior Shaping**: Successive approximation toward target behaviors
10. **Scent Detection**: Applied conditioning for detection training

### Custom Experiment Builder
- 3-step wizard for designing custom experiments
- Configure experiment type, parameters, and reinforcement schedules
- Adjustable ratios, intervals, and stimuli

### Real-Time Simulation
- Animated virtual rat with autonomous movement
- Interactive operant chamber environment
- Visual feedback for tone, food, and reinforcement delivery
- Lever press responses and behavioral tracking

### Data Visualization & Analysis
- Cumulative response records
- Response rate graphs over time
- Real-time statistics (responses, reinforcements, response rate, accuracy)
- Session event timeline

### Data Export & Submission
- **CSV Export**: Raw event data and statistics for detailed analysis
- **Text Report Export**: Formatted summary reports with experiment details, statistics, and event logs
- **Email Submission**: Send results directly to professors with student information and notes

## Architecture

### Frontend
- React SPA with TypeScript
- Wouter for routing
- TanStack Query for server state management
- Recharts for data visualization
- Shadcn UI component library
- Tailwind CSS for styling

### Backend
- Express.js REST API
- In-memory storage (MemStorage) for session data
- Zod for request validation
- Type-safe API contracts via shared schemas

### Data Model
- Experiment configurations (type, parameters, schedules)
- Session data (events, statistics, timestamps)
- Export formats (CSV, text reports)
- Email submissions (student info, professor email, notes)

## Recent Changes

**2026-02-26**: Blocking Effect Experiment (Phase-Based)
- Added dedicated "blocking" experiment type to schema and experiments
- Automatic phase progression every 15 trials (configurable):
  - Phase 1 (trials 1–15): Tone only — establishes tone-food association
  - Phase 2 (trials 16–30): Tone + Light compound — light is blocked (gains only ~0.02 learning per trial vs 0.15 for tone)
  - Phase 3 (trials 31+): Light only — demonstrates reduced/absent conditioned response due to blocking
- Phase indicator banner above the chamber (blue → purple → amber) shows current phase and trial count
- Toast notification when phase advances
- Light fixture drawn on top-left of canvas (mirror of speaker); glows yellow with rays and halo when active
- "Light Active" badge in chamber header during light presentations
- Light learning rate tracked via stimulusResponse (capped at 0.3 to show blocking)
- Tone conditioning unchanged (reaches 0.9 normally as expected for the blocking CS)
- Food delivery during compound phase increases both tone and (minimally) light associations

**2026-01-28**: CER Experiment with Baseline Operant Responding
- CER (Conditioned Emotional Response) experiment now includes baseline VI 1 minute schedule
  - Rat lever presses for food on VI 1' schedule (baseline operant behavior)
  - Tone (CS) paired with shock (US) to establish fear conditioning
  - Fear suppresses lever pressing during CS presentation
- Dual control system: "Deliver Food" button (gated by VI timer) and "Deliver Shock" button
- Visible VI timer that counts down and turns green when reinforcement is available
- Suppression ratio tracking with new event types:
  - response_during_cs: lever presses during tone/CS presentation
  - response_pre_cs: lever presses in pre-CS period before tone
  - suppression_ratio: calculated as During-CS / (Pre-CS + During-CS)
- New "Suppression Ratio Analysis" statistics card showing:
  - Pre-CS Response Rate
  - During-CS Response Rate
  - Avg Suppression Ratio (with interpretation: 0.5 = no suppression, approaching 0 = complete suppression)
  - CS-US Trials count
- Fear CR Probability statistic for CER experiments

**2024-12-30**: Drooling Animation & Food Visibility Fixes
- Improved food pellet visibility: now shows multiple tan/brown pellets with "Food!" label
- Extended food display time to 3 seconds for better visibility
- CR Probability now shows CURRENT learning rate (not historical ratio)
  - Starts at 10%, increases by 15% per correctly-timed CS-US pairing (up to 90%)
  - Decreases by 8% per unreinforced CS (extinction, down to 5% minimum)
- Fixed learning rate ref to ensure conditioned response uses latest value
- Drooling (salivation) occurs:
  - Always when food (US) is delivered
  - Probabilistically when tone (CS) sounds, based on current learning rate

**2024-12-30**: Paradigm-Specific Terminology & Procedural Graphics
- Fixed classical/respondent conditioning terminology (distinct from operant/reinforcement terminology):
  - Classical conditioning now uses: CS (conditioned stimulus), US (unconditioned stimulus), UR/CR terminology
  - Toast shows "US Delivered (Food)" with "Conditioning trial! CS-US pairing"
  - Badge shows "US Delivered!" instead of "Reinforced!"
  - Statistics show "CS Presentations", "US Deliveries (Trials)", "CR Rate", "CR Probability"
  - Charts show "CR Events" and "US Deliveries" for classical conditioning
- Operant conditioning retains: "Reinforcement", "Total Responses", "Response Rate" terminology
- Reverted from photorealistic images to procedural canvas graphics for better integration:
  - Brushed metal chamber walls with proper shading and gradients
  - Metal grid floor
  - Complete white lab rat with body, head, ear, eye, nose, whiskers, and tail
  - Lever and hopper properly positioned inside the chamber
- Statistics now count paradigm-appropriate events:
  - Classical: tone events → CS Presentations, food → US Deliveries, conditioned_response → CR metrics
  - Operant: response events → Total Responses, reinforcement → Reinforcements
- Accuracy metric hidden for classical conditioning (not applicable to respondent paradigm)

**2024-11-25**: Smooth Rat Movement & Visible Conditioned Response
- Replaced jittery per-frame random movement with smooth target-based wandering system
  - Rat picks random target, moves smoothly toward it, pauses 0.5-1.5 seconds, then picks new target
  - No more vibrating/jittering appearance
- Added visible conditioned response behavior for classical conditioning
  - Rat now visibly approaches food hopper when conditioned response or food event occurs
  - New behavior states: "approaching_food" and "eating" 
  - Behavior timeout management prevents timer conflicts
- Classical conditioning now presents first tone immediately when experiment starts (previously waited 8 seconds)
- Improved user experience with faster experiment start

**2024-11-09**: Accuracy Tracking & Response Event Improvements
- Implemented accuracy tracking for discrimination and scent detection experiments
- Added trial scheduler for discrimination: S+ (yellow) and S- (blue) alternate randomly every 5s (3s trial + 2s ITI)
- Introduced correct_response and incorrect_response event types for discrimination trials
- Fixed double-counting bug: each lever press now adds exactly one event (correct_response, incorrect_response, or response)
- Updated manual reinforcement to recognize all response types (response, correct_response, incorrect_response)
- Accuracy percentage displays in Session Statistics (correctResponses / totalResponses × 100)
- Visual stimulus indicators appear in operant chamber during trials

**2024-11-09**: Autonomous Behavior & Classical Conditioning Fixes
- Implemented rat state machine: wandering → approaching_lever → pressing_lever
- Fixed autonomous lever pressing interval to persist across behavior state changes
- Rat now physically moves to lever before pressing (not just triggers events while wandering)
- Added actual tone sound playback (800Hz sine wave, 0.5s duration) in classical conditioning
- Fixed classical conditioning to exclude lever pressing behavior
- Only operant experiments now have lever pressing (operant_fr/vr/fi/vi, extinction, shaping, discrimination, scent_detection)
- Classical conditioning and spontaneous recovery now show only appropriate badges (Tone Active, Conditioned Response)

**2024-11-08**: Initial implementation
- Complete experiment library with 10 pre-configured labs
- Custom experiment builder
- Animated rat environment with canvas rendering
- Real-time data visualization
- Session persistence via API
- CSV and text report export functionality
- Email submission integration
- Responsive design with Inter and Space Grotesk fonts
- Clean educational UI optimized for learning

## Technical Notes

### Export Formats
- **CSV**: Contains raw event data (timestamp, type, value) plus session statistics. Best for data analysis in Excel/R/Python.
- **PDF Report**: Professional formatted PDF document with experiment details, statistics, parameters, and event log (first 100 events). Generated server-side using PDFKit. Best for instructor submissions and formal reports.

### Experiment Types
All experiment types share common interfaces but have type-specific parameters:
- **Operant types** (operant_fr, operant_vr, operant_fi, operant_vi, extinction, shaping, discrimination, scent_detection) support schedule configuration and autonomous lever pressing behavior
- **Classical conditioning** and **spontaneous recovery** support tone presentation with audible 800Hz tone, food pairing, and conditioned responses (NO lever pressing)
- **Discrimination** requires S+ and S- stimulus definitions with trial scheduler (5s per trial: 3s stimulus + 2s ITI)
  - S+ trials: correct responses tracked when rat presses during yellow stimulus
  - S- trials: incorrect responses tracked when rat presses during blue stimulus
  - Accuracy percentage displayed in statistics
- **Shaping** defines target behavior sequences
- **Scent detection** configures scent location arrays with accuracy tracking

### Rat Behavior System
- **Movement**: Smooth target-based wandering system (no jittering/vibrating)
  - Rat picks a random target position, moves smoothly toward it
  - Pauses for 0.5-1.5 seconds, then picks new target
  - Much more natural appearance than random per-frame movement
- **Operant Experiments**: Rat exhibits autonomous lever pressing based on learning rate (starts at 10%, increases by 10% per reinforcement up to 90%)
  - Wandering: Smooth movement around chamber between random targets
  - Approaching lever: Rat moves toward lever when deciding to press
  - Pressing: Physical lever press at x=80, y=220, triggers "Lever Pressed!" badge
  - Returns to wandering after press
- **Classical Conditioning**: Rat shows visible conditioned responses (no lever behavior)
  - Tone presented immediately on start, then every 8 seconds with audible 800Hz sound
  - "Tone Active" badge during tone presentation (2s)
  - Conditioned response triggers rat to visibly approach food hopper
  - "Conditioned Response!" badge when rat responds to tone
  - Conditioned response rate increases by 15% per reinforcement (up to 90%)
- **Food Delivery**: When food/reinforcement occurs, rat visibly approaches food hopper to eat
  - Stays at hopper for ~2.5 seconds before returning to wandering

### Manual Reinforcement System
- All reinforcement is manual - students must click "Deliver Food" button
- 2-second timing window after behavior/stimulus for optimal reinforcement
- Latency tracking measures time between behavior and reinforcement delivery
- Learning rates increase with successful reinforcement

### Session Persistence
Sessions are saved to in-memory storage on the backend. The session ID is generated server-side and returned to the client for use in export/email operations.

## User Preferences

Target Audience: Psychology students and instructors teaching behavioral conditioning courses

Key Requirements:
- 15 total lab exercises (MVP includes 10, remaining 5 to be added in future)
- Both pre-configured and custom experiment design
- Data export for grading and analysis
- Email submission to professors
- Real-time behavioral simulation with visual feedback
