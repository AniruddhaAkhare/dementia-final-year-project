1. Final role structure

We will have four primary operational roles:

Patient
Doctor
Radiologist
Lab Technician

There will be no receptionist dashboard.

And per your instruction, we will not create an Admin dashboard.

The system can still have backend/system-level administration capabilities where technically necessary, but the user-facing product will focus on those four roles.

2. Role-specific dashboards

The dashboards will not be identical with different names.

Each dashboard will be designed around the actual workflow of that role.

👤 Patient Dashboard

The patient should see things such as:

Personal profile
Health overview
Current dementia assessment
Latest AI prediction
Prediction history
Confidence/probability
Risk level
XAI results
Brain visualization
MRI history
Medical history
Cognitive assessment history
Medication information
Upcoming appointments
Previous appointments
Follow-up schedule
Reminders
Doctor information
Hospital information
Recommended specialists
Nearby hospitals
Nearby MRI/diagnostic centers
Personal analytics
Disease-stage trends
Prediction trends
Medical reports
Medical Vault
Uploaded documents
Uploaded scans
X-rays
Prescriptions
Lab reports
Clinical reports
AI-generated reports
Emergency/high-risk alerts
Precautions
Lifestyle recommendations
Educational information

But the patient must not see another patient's information, internal clinical notes, radiologist workflow information, etc.

3. Patient Medical Vault

This is an important addition.

The patient gets a dedicated:

Medical Vault

Think of it as their centralized personal medical document repository.

They can upload:

MRI scans
CT scans
X-rays
Blood reports
Lab reports
Prescriptions
Doctor reports
Hospital discharge summaries
Previous diagnoses
Medical certificates
Cognitive assessment documents
Insurance/medical documents where appropriate
Any other healthcare-related document/image

Each uploaded item should have:

Document name
Category
Description
Upload date
Document date
Hospital/doctor
Tags
File type
File preview
AI-readable content where applicable
Secure storage
Search
Filtering
Download
Delete/archive

And importantly:

The RAG assistant should be able to understand the Medical Vault.

So the patient could ask:

"What did my MRI report from last month say?"

or:

"Compare my previous MRI report with my latest one."

or:

"What medications are mentioned in my uploaded documents?"

or:

"What did my doctor recommend during my last visit?"

The assistant should retrieve the relevant patient's authorized documents before answering.

4. Doctor Dashboard

The doctor gets a clinical workspace, not the patient's dashboard.

The doctor can access authorized patients and see:

Patient list
Patient profiles
Medical history
Family history
Lifestyle information
Medications
Clinical notes
Previous consultations
Appointment history
MRI history
Cognitive assessments
AI predictions
Prediction probabilities
Risk level
XAI results
Grad-CAM
Brain visualization
AI-generated clinical reports
Medical Vault documents relevant to the patient
Follow-up history
Upcoming appointments
Previous reports
Treatment/management notes
Recommendations
Patient timeline

The doctor can also:

Add clinical notes
Add assessments
Review AI results
Review MRI
Review XAI
Generate/review reports
Schedule follow-ups
Recommend specialists
Refer patients
Manage appointments
Ask the AI assistant about the patient

For example:

"Summarize this patient's complete history."

"What changed between the last two MRI assessments?"

"Show me this patient's prediction progression."

"What documents in the Medical Vault are relevant to the current assessment?"

5. Radiologist Dashboard

This should be imaging-centric.

The radiologist sees:

Assigned scans
Pending scans
Completed scans
MRI viewer
DICOM information
Slice navigation
Axial/coronal/sagittal views
Zoom
Pan
Window/level controls where applicable
AI prediction
Prediction probabilities
Grad-CAM
XAI results
AI-highlighted regions
3D brain visualization
Anatomical labels
Region importance
AI-generated observations
Radiology report generation
Report review
Report editing
Report approval/finalization
Previous scans
Comparison with previous scans

The radiologist should not need all the appointment-management and patient lifestyle-management features that a doctor needs.

6. Lab Technician Dashboard

The lab technician's interface should focus on the diagnostic/MRI workflow.

They can see:

Assigned investigations
Patient details necessary for the investigation
MRI/lab orders
Scan status
Upload scan
Upload DICOM
Upload images
Image quality validation
Scan metadata
Processing status
Failed processing cases
Rescan requirements
Completed uploads
Patient/scan history relevant to their work

They should not automatically see everything contained in a patient's medical history.

That is exactly the role-based principle you are asking for.

7. Universal AI Medical Assistant

This is one of the biggest architectural features.

Instead of putting a giant chatbot sidebar on every dashboard, we'll have a small AI assistant icon.

Something like:

AI Medical Assistant

Click it → dedicated chat interface opens.

The assistant is available from:

Patient dashboard
Doctor dashboard
Radiologist dashboard
Lab Technician dashboard

But the assistant's knowledge scope changes according to the authenticated user.

Patient asks:

"What does my MRI prediction mean?"

The system retrieves:

Their MRI
Their prediction
Their XAI
Their reports
Their Medical Vault
Their history

and answers accordingly.

Doctor asks:

"Give me a summary of patient X."

The assistant can retrieve the authorized patient's:

History
Reports
MRI
Prediction
XAI
Medications
Appointments
Clinical notes
Medical Vault
Radiologist asks:

"Compare this patient's current scan with the previous scan."

The assistant uses the imaging-related information available to that role.

Lab technician asks:

"Why did this MRI fail preprocessing?"

The assistant can explain the processing/error context available to that role.

This becomes a scope-aware RAG architecture, rather than a generic chatbot.

8. Critical security principle for the chatbot

This is extremely important.

We should never simply send the entire database to the LLM.

Instead:

Authenticated User
       ↓
Role
       ↓
Permissions
       ↓
Patient/Resource Scope
       ↓
Retrieval Layer
       ↓
Authorized Documents/Data
       ↓
LLM
       ↓
Response

So the LLM receives only information that the current user is authorized to access.

This is especially important because we're dealing with medical information.

9. LLM everywhere — except prediction

Your requirement is now clear:

AI/ML prediction

Use the dedicated trained deep-learning model.

The LLM should not make the dementia classification.

But LLMs can power the rest of the intelligence layer:

Medical RAG
Clinical explanations
Report generation
Patient explanations
Medical document summarization
Medical Vault Q&A
Doctor assistant
Radiologist assistant
Clinical history summarization
Recommendation explanations
Precaution information
Lifestyle guidance
Educational information
Appointment assistance
Hospital/doctor discovery orchestration
Natural-language analytics
Multilingual responses
Voice interaction
Conversational navigation

This separation is very important:

Prediction model = deterministic/validated medical ML pipeline

LLM = reasoning, retrieval, summarization, explanation and orchestration

10. Complete MRI → AI → XAI → Brain Visualization pipeline

This becomes one of the flagship features.

MRI Upload
     ↓
Validation
     ↓
Preprocessing
     ↓
Denoising
     ↓
Normalization
     ↓
Resizing
     ↓
Skull Stripping
     ↓
Contrast Enhancement
     ↓
AI Prediction
     ↓
Probability Distribution
     ↓
Risk Assessment
     ↓
Grad-CAM / XAI
     ↓
Anatomical Mapping
     ↓
3D Brain Visualization
     ↓
Clinical Explanation
     ↓
Report Generation

The final result should give the user multiple layers of information rather than one label.

11. AI Prediction Result

Example:

Prediction: Mild Dementia

Then:

Non-Demented: 4.2%
Very Mild: 18.3%
Mild: 69.1%
Moderate: 8.4%

Then:

Confidence: 69.1%

Risk: Moderate/High depending on the defined calibrated risk framework

Then XAI:

Grad-CAM
Heatmap
Attention
Region importance
Explanation

Then:

3D Brain Visualization

Then:

Clinical Report

Then:

Recommended next actions

12. 3D Brain Intelligence Layer

This will be more sophisticated than simply generating a decorative 3D brain.

We should aim for:

MRI viewer
Axial
Sagittal
Coronal
Slice navigation
Zoom
Pan
Contrast/window controls
3D view
Rotatable brain
Zoom
Anatomical regions
AI-highlighted areas
Region labels
Risk indicators
XAI overlay
Prediction information
Clickable regions
Region-level explanation

For example:

             ┌────────────────────┐
             │  Temporal Region   │
             │  AI Importance: 82%│
             │  Risk: Elevated    │
             └─────────┬──────────┘
                       │
                 [3D BRAIN]
                       │
        ┌──────────────┴──────────────┐
        │                             │
   Hippocampus                   Frontal Region
   Importance: 91%               Importance: 36%
   Risk: Elevated                Risk: Low

Again, anatomical claims should only be generated when supported by actual MRI registration/segmentation/atlas mapping.

13. Clinical report engine

The system should automatically create a structured report containing:

Patient information
Examination information
MRI information
AI prediction
Probability distribution
Confidence
Risk
XAI findings
Brain-region analysis
Visualizations
Historical comparison
Observations
Recommended follow-up
Precautions
Relevant medical knowledge
Clinical disclaimer

And:

Export PDF

The doctor/radiologist should be able to review/edit before finalization.

14. Medical RAG

This should be a serious RAG system, not a simple vector database demo.

Pipeline:

Medical Documents
      ↓
PDF / Document Parser
      ↓
Cleaning
      ↓
Chunking
      ↓
Metadata
      ↓
Embeddings
      ↓
Vector DB
      ↓
Retriever
      ↓
Reranker
      ↓
Context
      ↓
LLM
      ↓
Answer + Sources

And we should maintain different knowledge scopes:

Global medical knowledge

Available according to role.

Patient-specific knowledge

Only available to authorized users.

Clinical documents

Access controlled.

Medical Vault

Patient-specific and permission controlled.

15. Precautions / treatment / "cure" questions

The assistant should handle questions such as:

What precautions should I take?

What lifestyle changes are recommended?

Is dementia curable?

What treatments are available?

What cognitive tests are used?

What should I discuss with my neurologist?

But we should make the system clearly distinguish:

general medical information ≠ personalized medical diagnosis/treatment

For personalized recommendations, it should appropriately direct the user toward their clinician rather than pretending the LLM is their doctor.

16. Doctor + Hospital Discovery

After an AI result, the patient could see:

"Find Care Near Me"

Then:

Patient Location
      ↓
Live Location/Geocoding
      ↓
50 km Search Radius
      ↓
Hospital/Doctor Search
      ↓
Neurology / Memory Care / MRI / Diagnostics
      ↓
Map
      ↓
Cards
      ↓
Doctor Profiles
      ↓
Available Appointments

Mapbox can provide the map/visualization layer.

Real-time external data sources/search services should provide current:

Hospitals
Doctors
Ratings
Hours
Distance
Contact
Specialties
Availability where available

The LLM can then orchestrate and explain the results, but it should not invent them.

17. Appointment automation

After prediction:

AI Result
   ↓
Risk Level
   ↓
Recommended Follow-up
   ↓
Specialist Type
   ↓
Nearby Specialists
   ↓
Available Slots
   ↓
Patient Selects
   ↓
Appointment
   ↓
Confirmation
   ↓
Reminder

For example, a high-risk result could trigger:

"We recommend consulting a neurologist promptly."

Then show relevant nearby specialists and available appointment options.

18. Patient analytics

The patient should get their own analytics, not hospital-wide analytics.

For example:

Prediction history
Stage progression
Confidence history
MRI timeline
Appointment history
Follow-up adherence
Cognitive assessment history
Medication/reminder history
Document timeline

The doctor gets clinical analytics relevant to their authorized patients.

The radiologist gets imaging analytics.

The lab technician gets investigation/workflow analytics.

That separation will make the dashboards genuinely useful.

19. Multilingual + voice

System-wide:

Languages
English
Hindi
Marathi

The UI itself can be localized, while the AI assistant can understand/respond in the selected language.

Voice:

Voice Input
    ↓
Speech-to-Text
    ↓
Scope-Aware RAG
    ↓
LLM
    ↓
Response
    ↓
Text-to-Speech

So a patient could literally ask:

"माझ्या MRI रिपोर्टमध्ये काय सांगितले आहे?"

and receive a Marathi explanation based on their actual authorized information.

20. Emergency/high-risk workflow

If the prediction meets a defined high-risk threshold:

Prediction
   ↓
Risk Engine
   ↓
High Risk?
   ↓ YES
Urgent Alert
   ↓
Patient Notification
   ↓
Doctor Notification
   ↓
Priority Follow-up
   ↓
Nearby Specialist Discovery
   ↓
Appointment Assistance

The exact thresholds should be based on model validation/calibration and clinically defensible rules, not arbitrary LLM decisions.

21. Complete final product vision

So if we put everything together, the product becomes:

AI Dementia Care, Diagnosis Support & Clinical Intelligence Platform

with these major subsystems:

1. Authentication & RBAC
2. Patient Management
3. Patient Medical Vault
4. MRI/DICOM Management
5. MRI Preprocessing
6. Dementia Prediction Engine
7. Explainable AI
8. Grad-CAM
9. Attention Visualization
10. Anatomical Region Analysis
11. Interactive MRI Viewer
12. 3D Brain Visualization
13. AI Clinical Report Generator
14. Medical RAG
15. Clinical Document Search
16. Universal Scope-Aware AI Assistant
17. Patient Analytics
18. Clinical Analytics
19. Imaging Analytics
20. Lab Workflow Analytics
21. Doctor Discovery
22. Hospital Discovery
23. MRI Center Discovery
24. Map Integration
25. Appointment System
26. Follow-up Management
27. Medication Reminders
28. MRI Reminders
29. Cognitive Assessment Reminders
30. Risk Alerts
31. Emergency/Priority Workflow
32. Multilingual Support
33. Speech-to-Text
34. Text-to-Speech
35. Voice Navigation
36. Patient Timeline
37. Clinical Timeline
38. Prediction History
39. MRI History
40. Report History
41. Document Search
42. Personalized Medical Q&A
43. Patient-specific RAG
44. Doctor-specific RAG
45. Radiologist-specific RAG
46. Lab-specific RAG
47. PDF Reporting
48. Notifications
49. Secure File Storage
50. Audit/Access Control

And the four interfaces are:

                 ┌───────────────────────┐
                 │   Shared AI Platform  │
                 └───────────┬───────────┘
                             │
       ┌─────────────┬───────┼────────┬─────────────┐
       │             │       │        │             │
       ▼             ▼       ▼        ▼             │
   PATIENT        DOCTOR  RADIOLOGIST LAB TECH       │
   Dashboard     Dashboard Dashboard  Dashboard     │
       │             │       │        │             │
       └─────────────┴───────┴────────┘             │
                     │                              │
              Scope-Aware AI                        │
                 Assistant                          │
                     │                              │
              Medical Knowledge                     │
                     │                              │
        ┌────────────┴─────────────┐                │
        │                          │                │
   Patient Data              Global Medical        │
   Medical Vault             Knowledge              │
   MRI / XAI / Reports       Clinical Docs          │
        │                          │                │
        └────────────┬─────────────┘                │
                     │                              │
                 LLM/RAG                            │
                                                    │
                     ┌──────────────────────────────┘
                     │
              AI/ML Prediction
                     │
              MRI → Model → XAI
                     │
            ┌────────┴────────┐
            ▼                 ▼
       Brain/3D View      Clinical Report
            │                 │
            └────────┬────────┘
                     ▼
             Risk + Follow-up
                     │
                     ▼
          Doctor/Hospital Discovery
                     │
                     ▼
               Appointment