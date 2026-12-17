// Welche Themen es gibt und welche Übungsarten zu ihnen passen.

export const TYPES = {
  mc: { name: 'Multiple Choice', short: 'Auswählen', count: 10, hint: 'Eine richtige Antwort antippen.' },
  assign: { name: 'Zuordnen', short: 'Zuordnen', count: 5, hint: 'Kärtchen auf die passenden Felder legen.' },
  connect: { name: 'Verbinden', short: 'Verbinden', count: 5, hint: 'Zusammengehörige Paare mit Linien verbinden.' },
  cloze: { name: 'Lückentext', short: 'Lücke füllen', count: 10, hint: 'Fehlende Endung oder Form ergänzen.' },
  table: { name: 'Tabelle vervollständigen', short: 'Tabelle ergänzen', count: 3, hint: 'Lücken in Konjugationen und Deklinationen füllen.' },
  errors: { name: 'Fehler finden', short: 'Fehler finden', count: 3, hint: 'Falsche Formen in einer Tabelle aufspüren.' },
  build: { name: 'Tabelle zusammensetzen', short: 'Tabelle bauen', count: 3, hint: 'Eine leere Tabelle vollständig zusammensetzen.' }
};

export const MIXED = { id: 'mixed', name: 'Gemischt', count: 10, hint: 'Abwechslung aus allen passenden Übungsarten.' };

export const COUNTS = [3, 5, 10, 15, 20];

export const TOPICS = [
  { id: 'vokabeln', title: 'Vokabeln', types: ['mc', 'assign', 'connect'] },
  { id: 'personalendungen', title: 'Personalendungen', types: ['mc', 'assign', 'connect', 'cloze'] },
  { id: 'konjugationen', title: 'Konjugationen', types: ['mc', 'connect', 'cloze', 'table', 'errors', 'build'] },
  { id: 'esse', title: 'esse und posse', types: ['mc', 'connect', 'cloze', 'table', 'errors', 'build'] },
  { id: 'deklinationen', title: 'Deklinationen', types: ['mc', 'cloze', 'table', 'errors', 'build'] },
  { id: 'kasus', title: 'Kasus', types: ['mc', 'assign', 'connect'] },
  { id: 'pronomen', title: 'Pronomen', types: ['mc', 'assign', 'connect', 'table', 'errors', 'build'] },
  { id: 'hic', title: 'hic, haec, hoc', types: ['mc', 'cloze', 'table', 'errors', 'build'] },
  { id: 'adjektive', title: 'Adjektive (KNG)', types: ['mc', 'cloze'] },
  { id: 'fragen', title: 'Fragewörter', types: ['mc', 'assign', 'connect', 'cloze', 'table', 'errors', 'build'] },
  { id: 'praepositionen', title: 'Präpositionen', types: ['mc', 'assign', 'connect', 'cloze'] },
  { id: 'wortarten', title: 'Wortarten', types: ['mc', 'assign'] },
  { id: 'satzglieder', title: 'Satzglieder', types: ['mc', 'assign', 'connect'] },
  // „advanced“: späterer Stoff, gehört nicht zu „Alles gemischt“.
  { id: 'unregelmaessig', title: 'ire, ferre, velle', types: ['mc', 'connect', 'cloze', 'table', 'errors', 'build'], advanced: true },
  { id: 'formen', title: 'Unregelmäßige Formen', types: ['mc', 'connect', 'table', 'errors', 'build'], advanced: true },
  { id: 'stammformen', title: 'Stammformen', types: ['mc', 'connect', 'table', 'errors', 'build'], advanced: true },
  { id: 'deponentien', title: 'Deponentien', types: ['mc', 'connect', 'cloze', 'table', 'errors', 'build'], advanced: true },
  { id: 'partizipien', title: 'Partizipien', types: ['mc', 'assign', 'connect', 'cloze', 'table', 'errors', 'build'], advanced: true },
  { id: 'aci', title: 'AcI', types: ['mc', 'assign', 'connect', 'cloze'], advanced: true },
  { id: 'pcabl', title: 'PC und Abl. abs.', types: ['mc', 'assign', 'connect', 'cloze'], advanced: true },
  { id: 'relativ', title: 'Relativsätze', types: ['mc', 'cloze', 'assign', 'connect', 'table', 'errors', 'build'], advanced: true },
  { id: 'demonstrativ', title: 'ille, ipse, idem', types: ['mc', 'assign', 'connect', 'table', 'errors', 'build'], advanced: true },
  { id: 'alles', title: 'Alles gemischt', types: ['mc', 'assign', 'connect', 'cloze', 'table', 'errors', 'build'] }
];

export const topicById = (id) => TOPICS.find((t) => t.id === id);
export const typeName = (id) => (id === MIXED.id ? MIXED.name : TYPES[id]?.name ?? id);
export const topicName = (id) => topicById(id)?.title ?? id;
export const defaultCount = (type) => (type === MIXED.id ? MIXED.count : TYPES[type].count);
