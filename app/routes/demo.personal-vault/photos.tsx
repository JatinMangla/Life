import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  DemoButton,
  EmptyState,
  Modal,
  PageHeader,
  Row,
  Segmented,
  Stack,
  useDemo,
} from '~/components/demo';
import { addDays, formatDate } from '~/utils/demo';
import { ALBUMS, PHOTOS } from './data';
import type { Album, Photo } from './data';
import styles from './personal-vault.module.css';

const HUES: Record<Album, number> = { Coast: 215, Hills: 150, City: 275, Garden: 40 };

/** Artwork drawn from the photo's id, so it is the same on server and browser. */
const Art = ({ photo }: { photo: Photo }) => {
  const { id, album } = photo;
  const hue = HUES[album] + ((id * 17) % 50) - 25;
  const sunX = 60 + ((id * 73) % 280);
  const lift = (id * 29) % 50;
  const sky = `art-sky-${id}`;
  const night = album === 'City';

  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className={styles.art}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 55% ${night ? 18 : 55}%)`} />
          <stop offset="1" stopColor={`hsl(${hue + 50} 80% ${night ? 45 : 82}%)`} />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={`url(#${sky})`} />
      <circle cx={sunX} cy={70 + lift / 2} r={night ? 18 : 30} fill="hsl(45 95% 82%)" />
      {album === 'Coast' && (
        <>
          <path d="M0 180h400v120H0z" fill={`hsl(${hue - 10} 55% 38%)`} />
          <path
            d={`M0 ${235 - lift / 3}Q110 ${200 + lift / 2} 220 240T400 225V300H0Z`}
            fill="hsl(38 55% 70%)"
          />
        </>
      )}
      {album === 'Hills' && (
        <>
          <path
            d={`M0 ${200 - lift}L110 ${110 + lift}L210 200L300 ${100 + lift}L400 190V300H0Z`}
            fill={`hsl(${hue} 28% 38%)`}
          />
          <path
            d={`M0 240Q120 ${170 + lift} 240 235T400 220V300H0Z`}
            fill={`hsl(${hue - 20} 40% 26%)`}
          />
        </>
      )}
      {night &&
        [0, 1, 2, 3, 4, 5, 6].map(n => {
          const height = 80 + ((id * 31 + n * 47) % 110);
          return (
            <g key={n}>
              <rect
                x={n * 58}
                y={300 - height}
                width="52"
                height={height}
                fill={`hsl(${hue} 35% ${10 + (n % 3) * 4}%)`}
              />
              <path
                d={`M${n * 58 + 10} ${315 - height}h8v8h-8zM${n * 58 + 32} ${340 - height}h8v8h-8z`}
                fill="hsl(45 90% 70%)"
              />
            </g>
          );
        })}
      {album === 'Garden' && (
        <>
          <path d="M0 210Q200 170 400 215V300H0Z" fill="hsl(115 35% 34%)" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(n => (
            <circle
              key={n}
              cx={24 + n * 44}
              cy={220 + ((id * 13 + n * 37) % 60)}
              r={10 + ((n + id) % 4) * 3}
              fill={`hsl(${(hue + n * 23) % 360} 75% 62%)`}
            />
          ))}
        </>
      )}
    </svg>
  );
};

type Filter = 'All' | 'Favourites' | Album;

export const Photos = ({
  today,
  favourites,
  onFavourite,
}: {
  today: string;
  favourites: readonly number[];
  onFavourite: (id: number) => void;
}) => {
  const { toast } = useDemo();
  const [album, setAlbum] = useState<Filter>('All');
  const [openId, setOpenId] = useState<number>();
  const inAlbum = (photo: Photo, filter: Filter) =>
    filter === 'All' ||
    (filter === 'Favourites' ? favourites.includes(photo.id) : photo.album === filter);
  const visible = PHOTOS.filter(photo => inAlbum(photo, album));
  const current = PHOTOS.find(photo => photo.id === openId);
  const date = (photo: Photo) =>
    formatDate(addDays(today, -photo.age), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  const step = (by: number) => {
    const list = visible.some(photo => photo.id === openId) ? visible : PHOTOS;
    const at = list.findIndex(photo => photo.id === openId);
    setOpenId(list[(at + by + list.length) % list.length]?.id);
  };

  const keys = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') step(-1);
    if (event.key === 'ArrowRight') step(1);
  };

  return (
    <Stack>
      <PageHeader
        title="Photos"
        description="In the real setup photos live in Immich, an open-source app I deploy rather than build. This screen is a stand-in with generated artwork, and these photos are not end-to-end encrypted by the vault."
      />
      <div data-tour="albums" className={styles.albums}>
        <Segmented<Filter>
          label="Albums"
          value={album}
          onChange={setAlbum}
          items={(['All', ...ALBUMS, 'Favourites'] as const).map(id => ({
            id,
            label: id,
            count: PHOTOS.filter(photo => inAlbum(photo, id)).length,
          }))}
        />
      </div>
      {visible.length ? (
        <ul className={styles.gallery}>
          {visible.map(photo => (
            <li key={photo.id}>
              <button
                type="button"
                className={styles.tile}
                onClick={() => setOpenId(photo.id)}
              >
                <Art photo={photo} />
                <span className={styles.caption}>
                  {photo.title}
                  {favourites.includes(photo.id) && ' · favourite'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="No favourites yet." icon="heart">
          <DemoButton onClick={() => setAlbum('All')}>Show all photos</DemoButton>
        </EmptyState>
      )}
      <Modal
        open={!!current}
        title={current?.title ?? ''}
        onClose={() => setOpenId(undefined)}
      >
        {current && (
          // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- arrow keys add to the buttons below
          <div onKeyDown={keys} className={styles.lightbox}>
            <div role="img" aria-label={`Generated artwork: ${current.title}`}>
              <Art photo={current} />
            </div>
            <p className={styles.sub}>
              {current.album} album, {date(current)}
            </p>
            <Row>
              <DemoButton icon="back" aria-label="Previous photo" onClick={() => step(-1)} />
              <DemoButton icon="arrow" aria-label="Next photo" onClick={() => step(1)} />
              <DemoButton
                icon="heart"
                aria-pressed={favourites.includes(current.id)}
                onClick={() => {
                  onFavourite(current.id);
                  toast(
                    favourites.includes(current.id)
                      ? 'Removed from favourites.'
                      : 'Added to favourites.'
                  );
                }}
              >
                {favourites.includes(current.id) ? 'Remove favourite' : 'Favourite'}
              </DemoButton>
            </Row>
          </div>
        )}
      </Modal>
    </Stack>
  );
};
