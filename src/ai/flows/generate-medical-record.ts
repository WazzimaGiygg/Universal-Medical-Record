'use server';

/**
 * @fileOverview This file defines a Genkit flow for generating a comprehensive medical record from structured tab data.
 *
 * The flow takes the tab data as input and produces a formatted medical record in markdown format.
 * - generateMedicalRecord - The main function to trigger the medical record generation flow.
 * - GenerateMedicalRecordInput - The input type for the generateMedicalRecord function.
 * - GenerateMedicalRecordOutput - The output type for the generateMedicalRecord function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// Define the schema for a single item (title and content)
const ItemSchema = z.object({
  title: z.string().describe('Title of the item'),
  content: z.string().describe('Content of the item'),
});

// Define the schema for a single tab (title, description, and items)
const TabSchema = z.object({
  title: z.string().describe('Title of the tab'),
  description: z.string().describe('Description of the tab'),
  items: z.array(ItemSchema).describe('Items within the tab'),
});

// Define the input schema as a record of tabs
const GenerateMedicalRecordInputSchema = z.record(TabSchema).describe('Record of tabs containing medical information.');
export type GenerateMedicalRecordInput = z.infer<typeof GenerateMedicalRecordInputSchema>;

// Define the output schema as a string (markdown formatted medical record)
const GenerateMedicalRecordOutputSchema = z.object({
  record: z.string().describe('Comprehensive medical record in markdown format.'),
});
export type GenerateMedicalRecordOutput = z.infer<typeof GenerateMedicalRecordOutputSchema>;

export async function generateMedicalRecord(input: GenerateMedicalRecordInput): Promise<GenerateMedicalRecordOutput> {
  return generateMedicalRecordFlow(input);
}

const generateMedicalRecordPrompt = ai.definePrompt({
  name: 'generateMedicalRecordPrompt',
  input: {schema: GenerateMedicalRecordInputSchema},
  output: {schema: GenerateMedicalRecordOutputSchema},
  prompt: `You are an expert medical summarizer. You are given a series of "tabs", where each tab represents a different category of information about a patient. Each tab has a title, a description, and a series of items, where each item has a title and content.

  Your job is to generate a comprehensive medical record in markdown format, summarizing the information from all the tabs. Include only information that is relevant and important for a medical professional to know.

  Here are the tabs:
  {{#each (keys this)}}
  Tab {{@key}}:
    Title: {{this.[@key].title}}
    Description: {{this.[@key].description}}
    Items:
      {{#each this.[@key].items}}
      - Title: {{this.title}}
        Content: {{this.content}}
      {{/each}}
  {{/each}}
  `,
});

const generateMedicalRecordFlow = ai.defineFlow(
  {
    name: 'generateMedicalRecordFlow',
    inputSchema: GenerateMedicalRecordInputSchema,
    outputSchema: GenerateMedicalRecordOutputSchema,
  },
  async input => {
    const {output} = await generateMedicalRecordPrompt(input);
    return output!;
  }
);
