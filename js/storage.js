const KEY = "roadguard.inspections.v1";
export function getInspections() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); }
  catch { return []; }
}
export function saveInspection(record) {
  const all = getInspections();
  all.unshift(record);
  localStorage.setItem(KEY, JSON.stringify(all.slice(0,100)));
  return record;
}
export function deleteInspection(id) {
  localStorage.setItem(KEY, JSON.stringify(getInspections().filter(x=>x.id!==id)));
}
export function clearInspections() { localStorage.removeItem(KEY); }
