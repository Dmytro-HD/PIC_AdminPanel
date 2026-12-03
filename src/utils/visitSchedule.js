const normalize = entries => (entries || []).map(entry => ({
  networkId: String(entry.networkId?._id || entry.networkId),
  weekdays: [...new Set(entry.weekdays || [])].sort((a, b) => a - b),
})).filter(entry => entry.weekdays.length).sort((a, b) => a.networkId.localeCompare(b.networkId));

export function assertVisitScheduleSaved(requested, saved) {
  if (!Array.isArray(saved?.visitSchedule) || JSON.stringify(normalize(requested)) !== JSON.stringify(normalize(saved.visitSchedule))) {
    throw new Error('Сервер не зберіг графік ТТ. Оновіть і перезапустіть backend, потім повторіть збереження. Вибрані дні залишилися у формі.');
  }
}
