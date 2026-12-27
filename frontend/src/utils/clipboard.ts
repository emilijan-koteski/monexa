/** Copies a text through the page's selection, which also works inside apps that refuse the clipboard to websites. */
function copyThroughSelection(text: string): boolean {
  const holder = document.createElement('span');
  holder.textContent = text;
  holder.style.position = 'fixed';
  holder.style.opacity = '0';
  holder.style.userSelect = 'text';
  document.body.append(holder);
  const selection = window.getSelection();
  selection?.selectAllChildren(holder);
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    selection?.removeAllRanges();
    holder.remove();
  }
}

/** Copies a text and tells whether that worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyThroughSelection(text);
  }
}
