import { DEFAULT_LANGUAGE, SITE_URL } from '../config/publicPages';
import { Language } from '../enums/Language';

const LOCALES: Record<Language, string> = { [Language.EN]: 'en_US', [Language.MK]: 'mk_MK' };
const IMAGE_WIDTH = '1200';
const IMAGE_HEIGHT = '630';

interface PageHeadProps {
  title: string;
  description: string;
  image: string;
  imageText: string;
  language: Language;
  paths?: Record<Language, string>;
  structuredData?: object;
}

const absolute = (path: string): string => SITE_URL + path;

const toScriptText = (data: object): string => JSON.stringify(data).replace(/</g, '\\u003c');

/** What search engines and link previews read about a page. A page without addresses stays out of search results. */
function PageHead({ title, description, image, imageText, language, paths, structuredData }: PageHeadProps) {
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      {!paths && <meta name="robots" content="noindex" />}
      {paths && (
        <>
          <link rel="canonical" href={absolute(paths[language])} />
          {Object.values(Language).map((other) => (
            <link key={other} rel="alternate" hrefLang={other.toLowerCase()} href={absolute(paths[other])} />
          ))}
          <link rel="alternate" hrefLang="x-default" href={absolute(paths[DEFAULT_LANGUAGE])} />
          <meta property="og:url" content={absolute(paths[language])} />
        </>
      )}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Monexa" />
      <meta property="og:locale" content={LOCALES[language]} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={absolute(image)} />
      <meta property="og:image:type" content="image/png" />
      <meta property="og:image:width" content={IMAGE_WIDTH} />
      <meta property="og:image:height" content={IMAGE_HEIGHT} />
      <meta property="og:image:alt" content={imageText} />
      <meta name="twitter:card" content="summary_large_image" />
      {structuredData && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toScriptText(structuredData) }} />
      )}
    </>
  );
}

export default PageHead;
