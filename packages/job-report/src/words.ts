/** "1 butik", "2 butiker" */
export const counted = (count: number, one: string, several: string) => `${count} ${count === 1 ? one : several}`;

export const askClaude = "Blir det rött då också, be Claude titta";

export const openRed = "öppna den röda delen. Där står vad som hände";

export const again = `kör jobbet igen. ${askClaude}`;
