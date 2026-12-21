// Visual gesture duration in seconds, independent of cooldown.
const seconds = [0.328, 0.451, 0.611, 0.299, 0.741]
export const castDuration = (spell) => seconds[spell]
