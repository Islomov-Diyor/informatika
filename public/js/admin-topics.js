document.addEventListener('DOMContentLoaded', function () {
  var editModal = document.getElementById('edit-modal');
  if (!editModal) return;

  document.getElementById('btn-cancel-edit').addEventListener('click', function () {
    editModal.classList.add('hidden');
  });

  document.querySelectorAll('.btn-edit').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var topic = JSON.parse(btn.getAttribute('data-topic'));
      document.getElementById('edit-form').action = '/api/topics/' + topic._id;
      document.getElementById('edit-title').value = topic.title;
      document.getElementById('edit-description').value = topic.description || '';
      document.getElementById('edit-order').value = topic.order || 0;
      document.getElementById('edit-published').value = String(topic.isPublished !== false);
      editModal.classList.remove('hidden');
    });
  });
});
