// Hardcoded rather than fetched, since this is a fixed personal list — ids
// match the rows already seeded in Supabase (see
// supabase/migrations/0005_seed_event_tags_v2.sql) so outfit saves still
// reference real tag rows.
export const EVENT_TYPES = [
  { id: '03aa577d-b9e1-4d4f-b4c3-14fdd6b4fa7a', label: 'Casual' },
  { id: '135af0fb-c7d5-4d9f-8196-3bdc1f67fe43', label: 'Work' },
  { id: 'a589ff3a-6a3c-40fc-a2d2-56b5ef3c9964', label: 'Night Out' },
  { id: '4b8509cb-1def-427c-a0b7-80bc27058618', label: 'Formal' },
  { id: 'd23af9aa-3f46-4caf-8fb0-9f28785c463b', label: 'Home' },
  { id: '68b5329c-274e-456a-b753-31211475d82a', label: 'Gym' },
  // Seeded by 0006_logging_flow_v2.sql.
  { id: '024bcbf6-8f24-4115-8be1-01c1adeb3ff3', label: 'Lounge' },
];
