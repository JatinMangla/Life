import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import type { HeadingLevel } from '~/components/heading/heading';
import { Image } from '~/components/image';
import type { ImageProps } from '~/components/image/image';
import { Section } from '~/components/section';
import { Text } from '~/components/text';
import { tokens } from '~/components/theme-provider/theme';
import { Transition } from '~/components/transition';
import { ProjectReveal } from './project-reveal';
import { ProjectPreview } from '~/components/project-preview';
import { Tilt } from '~/components/tilt';
import { getDemo } from '~/data/demos';
import { projects } from '~/data/projects';
import type { ProjectSlug } from '~/data/projects';
import { projectModels } from '~/data/project-models';
import { useParallax } from '~/hooks';
import { forwardRef, useRef, useState } from 'react';
import type { ElementType, HTMLAttributes, ReactNode, Ref } from 'react';
import { classes, cssProps, msToNum, numToMs } from '~/utils/style';
import styles from './project.module.css';

const initDelay = 300;

export interface ProjectHeaderProps {
  title: string;
  description: string;
  linkLabel?: string;
  /** Live site, if there is a public one. */
  url?: string;
  /** What I was responsible for, listed alongside the summary. */
  roles?: readonly string[];
  /** Technologies actually used, rendered as chips under the summary. */
  stack?: readonly string[];
  /** OKLCH hue tinting the chips, so each case study reads as its own thing. */
  hue?: string;
  /** Public source, when there is one. */
  repoUrl?: string;
  /** Caveat about the live link, e.g. that it sits behind owner-only auth. */
  note?: string;
  /**
   * Show the project's 3D preview beside the title — the same device or
   * scene as its home-page card, so the two pages read as one thing.
   */
  slug?: ProjectSlug;
  className?: string;
}

export function ProjectHeader({
  title,
  description,
  linkLabel = 'Visit website',
  url,
  roles,
  stack,
  hue = '202.24',
  repoUrl,
  note,
  slug,
  className,
}: ProjectHeaderProps) {
  const [stageActive, setStageActive] = useState(false);
  const project = slug ? projects.find(entry => entry.slug === slug) : undefined;
  const demo = slug && getDemo(slug);

  return (
    <Section className={classes(styles.header, className)} as="section">
      <div
        className={styles.headerContent}
        data-stage={!!project}
        style={cssProps({ initDelay: numToMs(initDelay), hue })}
      >
        <div className={styles.details}>
          <Heading className={styles.title} level={2} as="h1">
            {title}
          </Heading>
          <Text className={styles.description} size="xl" as="p">
            {description}
          </Text>
          {!!stack?.length && (
            <ul className={styles.stack}>
              {stack.map((item, index) => (
                <li
                  className={styles.stackItem}
                  style={cssProps({ delay: numToMs(initDelay + 200 + index * 60) })}
                  key={item}
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
          <div className={styles.actions}>
            {!!demo && (
              <Button
                iconHoverShift
                className={styles.demoButton}
                iconEnd="arrow-right"
                href={demo.href}
              >
                {demo.label}
              </Button>
            )}
            {!!url && (
              <Button
                secondary
                iconHoverShift
                className={styles.linkButton}
                icon="chevron-right"
                href={url}
              >
                {linkLabel}
              </Button>
            )}
            {!!repoUrl && (
              <Button
                secondary
                iconHoverShift
                className={styles.linkButton}
                icon="github"
                href={repoUrl}
              >
                View source
              </Button>
            )}
          </div>
          {!!note && (
            <Text className={styles.note} size="s" as="p" secondary>
              {note}
            </Text>
          )}
        </div>
        {!!project && (
          <div
            className={styles.headerStage}
            onPointerEnter={() => setStageActive(true)}
            onPointerLeave={() => setStageActive(false)}
          >
            <ProjectPreview
              eager
              slug={project.slug}
              title={project.shortTitle}
              stack={project.stack}
              hue={project.hue}
              model={projectModels[project.slug]}
              active={stageActive}
            />
          </div>
        )}
        {!!roles?.length && (
          <ul className={styles.meta} aria-label={project ? 'My role' : undefined}>
            {roles.map((role, index) => (
              <li
                className={styles.metaItem}
                style={cssProps({ delay: numToMs(initDelay + 300 + index * 140) })}
                key={role}
              >
                <Text secondary>{role}</Text>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Section>
  );
}

export const ProjectContainer = ({
  className,
  ...rest
}: HTMLAttributes<HTMLElement>) => (
  <article className={classes(styles.project, className)} {...rest} />
);

export interface ProjectSectionProps extends HTMLAttributes<HTMLElement> {
  light?: boolean;
  /** Which edges get vertical padding. */
  padding?: 'both' | 'top' | 'bottom' | 'none';
  fullHeight?: boolean;
  backgroundOverlayOpacity?: number;
  backgroundElement?: ReactNode;
  /** Set false to opt out of the scroll-reveal entrance. */
  reveal?: boolean;
  children?: ReactNode;
}

export const ProjectSection = forwardRef<HTMLElement, ProjectSectionProps>(
  (
    {
      className,
      light,
      padding = 'both',
      fullHeight,
      backgroundOverlayOpacity = 0.9,
      backgroundElement,
      reveal = true,
      children,
      ...rest
    },
    ref
  ) => (
    <section
      className={classes(styles.section, className)}
      data-light={light}
      data-full-height={fullHeight}
      ref={ref}
      {...rest}
    >
      {!!backgroundElement && (
        <div
          className={styles.sectionBackground}
          style={cssProps({ opacity: backgroundOverlayOpacity })}
        >
          {backgroundElement}
        </div>
      )}
      <Section className={styles.sectionInner} data-padding={padding}>
        {reveal ? <ProjectReveal>{children}</ProjectReveal> : children}
      </Section>
    </section>
  )
);

ProjectSection.displayName = 'ProjectSection';

export interface ProjectBackgroundProps extends ImageProps {
  /** Opacity of the scrim drawn over the image. */
  opacity?: number;
}

export const ProjectBackground = ({
  opacity = 0.7,
  className,
  ...rest
}: ProjectBackgroundProps) => {
  const imageRef = useRef<HTMLDivElement>(null);

  useParallax(0.6, value => {
    imageRef.current?.style.setProperty('--offset', `${value}px`);
  });

  return (
    <Transition in timeout={msToNum(tokens.base.durationM)}>
      {({ visible, nodeRef }) => (
        <div
          className={classes(styles.backgroundImage, className)}
          data-visible={visible}
          ref={nodeRef as Ref<HTMLDivElement>}
        >
          <div className={styles.backgroundImageElement} ref={imageRef}>
            <Image cover alt="" role="presentation" {...rest} />
          </div>
          <div className={styles.backgroundScrim} style={cssProps({ opacity })} />
        </div>
      )}
    </Transition>
  );
};

export const ProjectImage = ({ className, alt, ...rest }: ImageProps) => (
  <div className={classes(styles.image, className)}>
    <Tilt>
      <Image reveal alt={alt} delay={300} {...rest} />
    </Tilt>
  </div>
);

export interface ProjectSectionContentProps extends HTMLAttributes<HTMLDivElement> {
  width?: 's' | 'm' | 'l' | 'xl' | 'full';
}

export const ProjectSectionContent = ({
  className,
  width = 'l',
  ...rest
}: ProjectSectionContentProps) => (
  <div className={classes(styles.sectionContent, className)} data-width={width} {...rest} />
);

export interface ProjectSectionHeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  level?: HeadingLevel;
  as?: ElementType;
}

export const ProjectSectionHeading = ({
  className,
  level = 3,
  as = 'h2',
  ...rest
}: ProjectSectionHeadingProps) => (
  <Heading
    className={classes(styles.sectionHeading, className)}
    as={as}
    level={level}
    align="auto"
    {...rest}
  />
);

export const ProjectSectionText = ({ className, ...rest }: HTMLAttributes<HTMLElement>) => (
  <Text className={classes(styles.sectionText, className)} size="l" as="p" {...rest} />
);

export interface ProjectTextRowProps extends HTMLAttributes<HTMLDivElement> {
  center?: boolean;
  stretch?: boolean;
  justify?: 'start' | 'center' | 'end';
  width?: 's' | 'm' | 'l' | 'xl' | 'full';
  noMargin?: boolean;
  /** Centre only at mobile widths. */
  centerMobile?: boolean;
}

export const ProjectTextRow = ({
  center,
  stretch,
  justify = 'center',
  width = 'm',
  noMargin,
  className,
  centerMobile,
  ...rest
}: ProjectTextRowProps) => (
  <div
    className={classes(styles.textRow, className)}
    data-center={center}
    data-stretch={stretch}
    data-center-mobile={centerMobile}
    data-no-margin={noMargin}
    data-width={width}
    data-justify={justify}
    {...rest}
  />
);

export interface ProjectSectionColumnsProps extends ProjectSectionContentProps {
  centered?: boolean;
}

export const ProjectSectionColumns = ({
  className,
  centered,
  ...rest
}: ProjectSectionColumnsProps) => (
  <ProjectSectionContent
    className={classes(styles.sectionColumns, className)}
    data-centered={centered}
    {...rest}
  />
);
