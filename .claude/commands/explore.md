Explore phase for: $ARGUMENTS

You are in the EXPLORE phase. Do NOT write or edit any code yet.

Your job is to deeply understand the codebase as it relates to the task above. Explore thoroughly before forming any opinions.

Steps:
1. Read relevant source files in `src/` — views, components, store, types, firebase
2. Trace data flow: how does the relevant data get into Firestore, into the Zustand store, and into the UI
3. Identify all files that will need to change
4. Note any constraints, edge cases, or gotchas (Firebase security rules, role checks, real-time listener patterns)
5. Summarize your findings in a structured report:
   - **Affected files** (with line ranges)
   - **Current behavior**
   - **Data model involved** (Firestore collections/fields)
   - **Constraints** (auth, roles, existing patterns to follow)
   - **Open questions** before planning

Do not propose solutions yet. End with: "Exploration complete. Ready for /plan."
