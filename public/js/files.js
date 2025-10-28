// === Fichier : files.js ===

// Fonction pour formater la taille (Ko → Mo si besoin)
function formatSize(sizeKo) {
  const size = parseFloat(sizeKo);
  return size > 1024 ? `${(size / 1024).toFixed(2)} Mo` : `${size} Ko`;
}

// Charger la liste des fichiers depuis l'API
fetch('/api/upload/files', {
  headers: {
    'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
  }
})
  .then(res => {
    if (!res.ok) throw new Error('Erreur API');
    return res.json();
  })
  .then(files => {
    const container = document.getElementById('files-container');
    container.innerHTML = '';

    if (!files.length) {
      container.innerHTML = '<p>Aucun fichier disponible pour le moment.</p>';
      return;
    }

    files.forEach(file => {
      const div = document.createElement('div');
      div.className = 'file-item';

      // Icône selon le type
      let icon = '📄';
      if (file.type === 'images') icon = '🖼️';
      else if (file.type === 'audio') icon = '🎵';
      else if (file.type === 'video') icon = '🎬';

      div.innerHTML = `
        <div class="file-info">
          <span class="file-icon">${icon}</span>
          <a href="${file.url}" target="_blank" class="file-name">${file.name}</a>
        </div>
        <div class="file-meta">
          <span>${file.type}</span>
          <span>${formatSize(file.size)}</span>
          <button class="btn-delete" data-type="${file.type}" data-name="${file.name}">🗑️</button>
        </div>
      `;

      container.appendChild(div);
    });

    // Ajoute les événements de suppression
    document.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async () => {
        const type = btn.dataset.type;
        const name = btn.dataset.name;

        if (confirm(`Supprimer le fichier "${name}" ?`)) {
          try {
            const res = await fetch(`/api/upload/${type}/${name}`, {
              method: 'DELETE',
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
              }
            });
            const data = await res.json();

            if (res.ok) {
              alert(data.message);
              btn.closest('.file-item').remove();
            } else {
              alert(data.error || 'Erreur lors de la suppression');
            }
          } catch (err) {
            console.error(err);
            alert('Erreur réseau.');
          }
        }
      });
    });
  })
  .catch(err => {
    console.error('Erreur chargement fichiers:', err);
    document.getElementById('files-container').innerHTML =
      '<p>Erreur lors du chargement des fichiers.</p>';
  });

// Bouton retour
document.getElementById('back-btn').addEventListener('click', () => {
  window.location.href = 'index.html';
});
