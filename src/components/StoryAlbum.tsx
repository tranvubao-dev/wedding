import { ALBUM_IMAGES } from '../data';
import { WEDDING_CONFIG } from '../config';
import { albumImageSources, ALBUM_COVER_SIZES } from '../imageUtils';

const wideSizes =
  '(max-width: 700px) calc(100vw - 40px), (max-width: 1200px) calc(100vw - 80px), 1120px';
const chapterSizes: Record<string, readonly string[]> = {
  beginning: [
    '(max-width: 700px) calc(100vw - 40px), (max-width: 1020px) calc(100vw - 80px), 940px',
    '(max-width: 700px) calc((100vw - 52px) / 2), (max-width: 1020px) calc((100vw - 100px) / 2), 460px',
  ],
  'little-things': [
    '(max-width: 700px) calc(100vw - 40px), (max-width: 1200px) calc((100vw - 120px) / 2), 540px',
  ],
  promise: [
    '(max-width: 700px) calc((100vw - 52px) * 0.6), (max-width: 1200px) calc((100vw - 100px) * 0.6924), 762px',
    '(max-width: 700px) calc((100vw - 52px) * 0.4), (max-width: 1200px) calc((100vw - 100px) * 0.3077), 339px',
  ],
  wedding: ['(max-width: 700px) calc(100vw - 40px), (max-width: 800px) calc(100vw - 80px), 720px'],
  home: [
    '(max-width: 700px) calc((100vw - 40px) * 0.85), (max-width: 1200px) calc((100vw - 120px) / 2), 540px',
  ],
};

interface StoryAlbumProps {
  onOpenImage: (index: number) => void;
}

export default function StoryAlbum({ onOpenImage }: StoryAlbumProps) {
  const story = WEDDING_CONFIG.content.albumStory;
  const photo = (id: string, sizes = wideSizes) => {
    const index = ALBUM_IMAGES.findIndex((image) => image.id === id);
    const image = ALBUM_IMAGES[index];
    if (!image) return null;

    return (
      <button
        key={id}
        type="button"
        className="story-photo protected-photo"
        onClick={() => onOpenImage(index)}
        onContextMenu={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        aria-label={`${WEDDING_CONFIG.copy.invitationView.viewPortrait}: ${image.caption}`}
      >
        <img
          {...albumImageSources(image)}
          sizes={sizes}
          draggable={false}
          alt={image.caption}
          loading="lazy"
          decoding="async"
        />
        <span className="story-photo-hint" aria-hidden="true">
          Xem ảnh
        </span>
      </button>
    );
  };

  return (
    <section id="wedding-album" className="story-album" aria-labelledby="story-title">
      <header className="story-intro wedding-reveal">
        <p className="story-eyebrow">{story.eyebrow}</p>
        <h2 id="story-title" className="story-title" lang="en">
          {story.title} <em>{story.titleEmphasis}</em>
        </h2>
        <p className="story-description">{story.subtitle}</p>
        <span className="story-rule" aria-hidden="true" />
      </header>

      <div className="story-cover wedding-reveal">
        {photo(story.coverImage, ALBUM_COVER_SIZES)}
        <p className="story-cover-caption">
          {WEDDING_CONFIG.couple.groomName} <span aria-hidden="true">&amp;</span>{' '}
          {WEDDING_CONFIG.couple.brideName}
        </p>
      </div>

      {story.chapters.map((chapter) => (
        <section
          key={chapter.id}
          className={`story-chapter story-chapter-${chapter.id}`}
          aria-labelledby={`story-${chapter.id}`}
        >
          <header className="story-chapter-heading wedding-reveal">
            <p className="story-eyebrow" lang="en">
              {chapter.label}
            </p>
            <h3 id={`story-${chapter.id}`} lang="en">
              {chapter.title}
            </h3>
            {chapter.description && <p className="story-description">{chapter.description}</p>}
            <span className="story-rule" aria-hidden="true" />
          </header>
          <div className="story-photos wedding-reveal">
            {chapter.images.map((id, index) => {
              const sizes = chapterSizes[chapter.id];
              return photo(id, sizes?.[Math.min(index, sizes.length - 1)]);
            })}
          </div>
        </section>
      ))}

      <footer className="story-invitation wedding-reveal">
        <span className="story-rule" aria-hidden="true" />
        <h3 lang="en">{story.closingTitle}</h3>
        <p className="story-description">{story.closingMessage}</p>
        <a className="story-rsvp" href="#wedding-rsvp">
          Xác nhận tham dự
        </a>
        <p className="story-eyebrow" lang="en">
          {story.signoff}
        </p>
      </footer>
    </section>
  );
}
