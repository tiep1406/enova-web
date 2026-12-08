// Đổi ảnh chính ở trang chi tiết sản phẩm.
document.querySelectorAll('[data-ct-thumb]').forEach((button) =>
  button.addEventListener('click', () => {
    document.getElementById('product-main-view-img').src = button.dataset.ctThumb
    document.querySelectorAll('[data-ct-thumb]').forEach((b) => b.toggleAttribute('aria-current', b === button))
  }),
)
