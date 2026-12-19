import { getBookmarks, toggleBookmark } from '../bookmarks';

const sizeKey = 'reader-size';
const fontKey = 'reader-font';

function preferences() {
  try {
    return {
      size: Number(localStorage.getItem(sizeKey)) || 19,
      font: localStorage.getItem(fontKey) === 'sans' ? 'sans' : 'book',
    };
  } catch {
    return { size: 19, font: 'book' };
  }
}

export function setupControls(root: HTMLElement) {
  const slug = root.dataset.reader!;
  const prose = root.querySelector<HTMLElement>('.prose')!;
  const type = root.querySelector<HTMLDialogElement>('dialog.type')!;
  const zoom = root.querySelector<HTMLDialogElement>('dialog.zoom')!;
  const outline = root.querySelector<HTMLDialogElement>('dialog.outline');
  const marker = root.querySelector('.stream .minnow')?.cloneNode(true);
  const toast = document.getElementById('toast');
  const saveButton = root.querySelector<HTMLButtonElement>('[data-do="save"]')!;
  const template = root.querySelector<HTMLTemplateElement>('[data-copy-control]')!;
  const settings = preferences();
  const controller = new AbortController();
  const { signal } = controller;
  let timeout: number | undefined;

  function notify(text: string) {
    if (!toast || signal.aborted) return;
    toast.textContent = text;
    toast.classList.add('show');
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => toast.classList.remove('show'), 1900);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify('已复制');
    } catch {
      if (signal.aborted) return;
      const box = document.createElement('textarea');
      box.value = text;
      box.style.cssText = 'position:fixed;left:-100vw;top:0';
      document.body.append(box);
      box.select();
      try {
        notify(document.execCommand('copy') ? '已复制' : '请选中文字后手动复制');
      } catch {
        notify('请选中文字后手动复制');
      } finally {
        box.remove();
      }
    }
  }

  function applyType() {
    settings.size = Math.min(24, Math.max(16, settings.size));
    prose.style.setProperty('--text-size', settings.size + 'px');
    prose.classList.toggle('plain', settings.font === 'sans');
    type.querySelector('output')!.value = settings.size + ' px';
    type.querySelector<HTMLButtonElement>('[data-do="smaller"]')!.disabled = settings.size <= 16;
    type.querySelector<HTMLButtonElement>('[data-do="larger"]')!.disabled = settings.size >= 24;
    type.querySelectorAll<HTMLButtonElement>('[data-face]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.face === settings.font));
    });
  }

  function showBookmark(saved: boolean) {
    saveButton.setAttribute('aria-pressed', String(saved));
    saveButton.title = saved ? '取消收藏' : '收藏文章';
    saveButton.setAttribute('aria-label', saveButton.title);
  }

  function showPhoto(source: HTMLImageElement) {
    const image = zoom.querySelector('img')!;
    image.src = source.currentSrc || source.src;
    image.alt = source.alt;
    zoom.showModal();
  }

  applyType();
  showBookmark(getBookmarks().has(slug));
  prose.querySelectorAll('.code-head').forEach(head => {
    if (!head.querySelector('button')) head.append(template.content.cloneNode(true));
  });
  prose.querySelectorAll('img').forEach(image => {
    if (image.closest('a')) return;
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', '放大图片 ' + image.alt);
  });
  root.addEventListener('keydown', event => {
    if (event.target instanceof HTMLImageElement && prose.contains(event.target) && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      showPhoto(event.target);
    }
  }, { signal });

  root.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const dialog = target.closest('dialog');
    if (dialog) {
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      const outside = event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
      if ((target === dialog && outside) || target.closest('[data-dismiss], [data-jump], .zoom img')) {
        dialog.close();
        return;
      }
    }
    if (target instanceof HTMLImageElement && target.matches('.prose img[role="button"]')) {
      showPhoto(target);
      return;
    }
    const button = target.closest('button');
    if (!button) return;
    const action = button.dataset.do;
    if (button.dataset.face || action === 'smaller' || action === 'larger') {
      if (button.dataset.face) settings.font = button.dataset.face;
      else settings.size += action === 'smaller' ? -1 : 1;
      applyType();
      try {
        localStorage.setItem(sizeKey, String(settings.size));
        localStorage.setItem(fontKey, settings.font);
      } catch { /* Keep the current page usable when storage is unavailable. */ }
    } else if (action === 'outline' && outline) {
      const current = root.querySelector<HTMLElement>('.toc [aria-current]')?.dataset.jump;
      const links = outline.querySelectorAll<HTMLElement>('[data-jump]');
      links.forEach(link => {
        if (link.dataset.jump === current) {
          link.setAttribute('aria-current', 'location');
          if (marker) link.prepend(marker);
        } else link.removeAttribute('aria-current');
      });
      outline.showModal();
      outline.querySelector<HTMLElement>('[aria-current]')?.scrollIntoView({ block: 'nearest' });
    } else if (action === 'type') type.showModal();
    else if (action === 'save') {
      const saved = toggleBookmark(slug);
      showBookmark(saved);
      saveButton.classList.toggle('stamped', saved);
      notify(saved ? '已加入我的收藏' : '已取消收藏');
    } else if (action === 'link') void copy(location.href);
    else if (action === 'copy') {
      const code = button.closest('.code-block')?.querySelector('code');
      if (code) void copy(code.textContent ?? '');
    }
  }, { signal });

  document.addEventListener('astro:before-swap', () => {
    controller.abort();
    window.clearTimeout(timeout);
    toast?.classList.remove('show');
    root.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog => dialog.close());
  }, { once: true });
}
