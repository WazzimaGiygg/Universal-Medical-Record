# **App Name**: Universal Medical Record

## Core Features:

- Tab Management: Create, rename, and delete tabs for organizing patient information.
- Item Creation: Add items with titles and content to each tab to record specific details.
- Data Persistence: Save and load the entire record (all tabs and items) to and from a JSON file.
- Encryption: Encrypt the saved data with a password for enhanced security using CryptoJS.
- Record Generation: Generate comprehensive medical records from unstructured tab data using a generative AI tool. The LLM will reason to decide whether or not any given piece of information will make a valuable contribution to the output. The content of the new 'Generated record' tab should use markdown.
- Printing: Print the entire record, active tab, or sections thereof.

## Style Guidelines:

- Primary color: Deep blue (#3F51B5) for trustworthiness and stability.
- Background color: Light gray (#F5F5F5) for a clean and professional look.
- Accent color: Teal (#009688) for highlighting important actions and information.
- Body and headline font: 'Inter', sans-serif, for a modern, neutral, and highly readable feel. Inter will be used for both headings and body copy, to provide maximum legibility in a context where detailed text will be present.
- Use a consistent set of medical-themed icons from a single library (e.g., FontAwesome) to visually represent different data types.
- Maintain a clean and organized layout with consistent spacing and alignment to ensure ease of use.
- Use subtle transitions and animations (e.g., when switching tabs or adding new items) to provide feedback and enhance the user experience.