import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import GlassFolder, {
  type ArtPreset,
  type FolderFile,
  type FolderMenuItem,
} from '../components/ui/glass-folder-cards';
import { navigateWithMorph } from '../components/ui/MorphTransition';
import { FEATURE_FOLDERS } from '../tools/registry';
import { usePageTitle } from '../hooks/usePageTitle';

const FOLDER_ART: Record<string, ArtPreset> = {
  tasks: 'verdant',
  pdf: 'ember',
};

const FILE_ART: ArtPreset[] = ['dusk', 'aurora', 'verdant', 'glacier'];

function useFolderWidth(): number {
  const [width, setWidth] = useState(() =>
    typeof window === 'undefined' ? 340 : Math.min(340, Math.max(240, window.innerWidth - 40))
  );

  useEffect(() => {
    const update = () => setWidth(Math.min(340, Math.max(240, window.innerWidth - 40)));
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return width;
}

function useDarkTone(): 'light' | 'dark' {
  const [dark, setDark] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return dark ? 'dark' : 'light';
}

export default function LandingPage() {
  usePageTitle('Overclocked — Local tasks & tools');
  const navigate = useNavigate();
  const folderWidth = useFolderWidth();
  const tone = useDarkTone();

  const openFromFolder = (path: string) => {
    navigateWithMorph(path, navigate, { direction: 'forward' });
  };

  return (
    <div className="mx-auto w-full max-w-[960px] px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
      <section className="max-w-[60ch]">
        <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
          Tasks and file tools that stay in your browser.
        </h1>
        <p className="mt-3 text-sm text-muted">
          Open a folder to fan out its tools. Tasks live on this device, and files you edit with
          the tools are processed here — never uploaded or stored.
        </p>
      </section>

      <section
        aria-label="Feature folders"
        className="mt-10 grid justify-items-center gap-x-8 gap-y-10 sm:grid-cols-2"
      >
        {FEATURE_FOLDERS.map((folder, index) => {
          const art = FOLDER_ART[folder.id] ?? 'dusk';
          const files: FolderFile[] = folder.items.map((item, itemIndex) => ({
            name: item.title,
            meta: item.meta,
            href: item.path,
            art: FILE_ART[itemIndex % FILE_ART.length],
          }));
          const menu: FolderMenuItem[] = folder.items.map(item => ({
            label: `Open ${item.title}`,
            onSelect: () => openFromFolder(item.path),
          }));

          return (
            <div key={folder.id} className="flex flex-col items-center">
              <GlassFolder
                label={folder.title}
                tone={tone}
                art={art}
                seed={index + 3}
                files={files}
                action="more"
                menu={menu}
                onFileSelect={(_file, fileIndex) => {
                  const item = folder.items[fileIndex];
                  if (!item) return false;
                  openFromFolder(item.path);
                  return false;
                }}
                width={folderWidth}
                appear
                appearDelay={index * 140}
              />
              <p className="mt-4 max-w-[300px] text-center text-xs text-muted">
                {folder.description}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
