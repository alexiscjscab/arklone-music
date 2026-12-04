export function getGreeting() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'Buenos días';
  }

  return hour < 19 ? 'Buenas tardes' : 'Buenas noches';
}