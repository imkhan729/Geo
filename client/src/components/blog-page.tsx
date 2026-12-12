import { ReactNode, useEffect } from "react";
import { Link } from "wouter";
import { Calendar, Clock } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MoreTools } from "@/components/more-tools";
import { AdsterraRectangle, AdsterraNative } from "@/components/adsterra";
import { KeyTakeaways, BlogFigure, BlogFaq, useBlogFaqSchema } from "@/components/blog-extras";
import { updatePageSEO, injectPageSchema, AUTHOR_SCHEMA, SEOConfig } from "@/lib/seo";

/** Shared shell for blog guides, matching the existing article layout. */
export function BlogPageLayout(props: {
  slug: string;
  seo: SEOConfig;
  category: string;
  h1: string;
  intro: string;
  dateDisplay: string;
  dateIso: string;
  readingTime: string;
  children: ReactNode;
}) {
  useBlogFaqSchema(props.slug);
  useEffect(() => {
    updatePageSEO(props.seo);
    const url = `https://freegeotagger.com${props.seo.canonical}`;
    injectPageSchema(`blog-${props.slug}-article`, {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: props.h1,
      description: props.seo.description,
      datePublished: props.dateIso,
      dateModified: props.dateIso,
      author: AUTHOR_SCHEMA,
      publisher: {
        "@type": "Organization",
        name: "FreeGeoTagger",
        url: "https://freegeotagger.com",
        logo: { "@type": "ImageObject", url: "https://freegeotagger.com/favicon.png" },
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      inLanguage: "en-US",
    });
    injectPageSchema(`blog-${props.slug}-breadcrumb`, {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://freegeotagger.com/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://freegeotagger.com/blog" },
        { "@type": "ListItem", position: 3, name: props.h1, item: url },
      ],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="outline-none flex-1">
        <div className="container mx-auto px-4 max-w-3xl py-12 md:py-16">
          <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-8" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-foreground transition-colors">Blog</Link>
            <span>/</span>
            <span className="text-foreground">{props.category}</span>
          </nav>
          <header className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs font-medium bg-primary/10 text-primary px-2.5 py-1 rounded-full">{props.category}</span>
            </div>
            <h1 className="font-display font-bold text-3xl md:text-4xl leading-tight tracking-tight mb-4">{props.h1}</h1>
            <p className="text-muted-foreground text-lg leading-relaxed mb-5">{props.intro}</p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground border-t border-b border-border py-3">
              <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {props.dateDisplay}</span>
              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {props.readingTime}</span>
              <span className="text-muted-foreground/60">By Jimmy Dickinson</span>
            </div>
          </header>
          <article className="prose prose-sm md:prose-base dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-bold prose-a:text-primary">
            {props.children}
            <BlogFaq slug={props.slug} />
          </article>
          <div className="mt-10">
            <AdsterraNative />
          </div>
        </div>
        <MoreTools currentPath={props.seo.canonical} />
      </main>
      <Footer />
    </div>
  );
}

export { KeyTakeaways, BlogFigure, AdsterraRectangle };
