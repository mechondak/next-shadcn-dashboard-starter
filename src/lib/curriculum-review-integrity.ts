// This shared contract contains no secrets and no database access.
export const REVIEW_PIPELINE_VERSION = 'review-workbench-0.2.1';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SHA = /^[a-f0-9]{64}$/i;
export function canonicalUuid(value: string) {
  if (typeof value !== 'string' || !UUID.test(value)) throw new Error('Invalid identifier');
  return value.toLowerCase();
}
export function canonicalSha(value: string) {
  if (typeof value !== 'string' || !SHA.test(value)) throw new Error('Invalid source fingerprint');
  return value.toLowerCase();
}
export function bookScope(book: {id:string;sha256:string} | null) {
  return book ? canonicalUuid(book.id) + ':' + canonicalSha(book.sha256) : '';
}
export function pageScope(scope: string, page: {id:string;page_number:number} | null) {
  return scope && page ? scope + ':' + canonicalUuid(page.id) + ':' + page.page_number : '';
}
export function coherent<T>(expected: string, value: {scope:string;data:T} | null): T | null {
  return expected && value?.scope === expected ? value.data : null;
}
export function canonicalPageEvidence(page: {raw_text:unknown; page_structure:unknown}) {
  const structure = page.page_structure && typeof page.page_structure==='object' && !Array.isArray(page.page_structure)
    ? page.page_structure as Record<string,unknown> : {};
  const str=(v:unknown)=>typeof v==='string'?v:'';
  return {sourceText:str(page.raw_text), pgText:str(structure.pg_text)||str(structure.pgText), ketabText:str(structure.ketab_text)||str(structure.ketabText)};
}
export function validReviewStatus(value:unknown) {
  return ['draft_saved','second_review_required','decorative_no_body_text'].includes(value as string);
}
