/** How many cards on the AI Capture page aren't saved yet, so Sign out can warn before losing them. */
export const unsavedCards = { count: 0 };

export const unsavedCardsTitle = (n: number) => (n === 1 ? "1 card isn't saved yet" : `${n.toLocaleString()} cards aren't saved yet`);

export const unsavedCardsText = (n: number) => {
  const them = n === 1 ? "it" : "them";
  return `If you leave now, you'll have to upload ${them} again. To keep ${them}, stay here and press Submit all.`;
};
