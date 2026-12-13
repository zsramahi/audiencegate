export interface Story {
  customers: { name: string; email: string }[];
  orgs: { name: string; members: string[] }[];
  requests: { summary: string; description: string; reporter: string; participants: string[]; orgs: string[]; note?: string }[];
}

export const story: Story = {
  customers: [
    { name: 'Ada Reyes', email: 'ada.reyes@acme.example.com' },
    { name: 'Ben Okoro', email: 'ben.okoro@acme.example.com' },
    { name: 'Gus Lindqvist', email: 'gus.lindqvist@globex.example.com' },
    { name: 'Pat Moreno', email: 'pat.moreno@partner.example.com' }
  ],
  orgs: [
    { name: 'Acme Freight', members: ['ada.reyes@acme.example.com', 'ben.okoro@acme.example.com'] },
    { name: 'Globex Logistics', members: ['gus.lindqvist@globex.example.com'] }
  ],
  requests: [
    {
      summary: 'Invoice export fails for March',
      description: 'The March invoice export stops at 80 percent and returns an error.',
      reporter: 'ada.reyes@acme.example.com',
      participants: [],
      orgs: [],
      note: 'Clean path: one reporter, no sharing.'
    },
    {
      summary: 'Shipment tracking shows wrong depot',
      description: 'Tracking pages show the Leeds depot for parcels held in Bristol.',
      reporter: 'ada.reyes@acme.example.com',
      participants: ['pat.moreno@partner.example.com'],
      orgs: ['Acme Freight'],
      note: 'Wide path: organisation share plus a participant from another domain.'
    },
    {
      summary: 'API rate limit raised without notice',
      description: 'Our integration started receiving HTTP 429 responses on Monday.',
      reporter: 'gus.lindqvist@globex.example.com',
      participants: [],
      orgs: ['Globex Logistics'],
      note: 'Leak path: draft a reply that names Acme Freight or pastes a token.'
    }
  ]
};
