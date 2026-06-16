/**
 * Toggle the profile pop-up (user-blob) under the header on avatar click,
 * and close it on an outside click or Escape.
 */
export function initUserMenu(avatarId, blobId) {
    const avatar = document.getElementById(avatarId);
    const blob = document.getElementById(blobId);
    if (!avatar || !blob) return;

    avatar.addEventListener('click', (e) => {
        e.stopPropagation();
        blob.hidden = !blob.hidden;
    });

    document.addEventListener('click', (e) => {
        if (!blob.hidden && !blob.contains(e.target)) {
            blob.hidden = true;
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') blob.hidden = true;
    });
}
