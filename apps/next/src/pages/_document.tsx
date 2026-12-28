import { Head, Html, Main, NextScript } from "next/document";

import {
  openSans,
  outfit,
  statusBarColors,
  theme,
} from "@quenti/lib/chakra-theme";

import { ColorModeScript } from "@chakra-ui/react";

const Document = () => {
  return (
    // Page translators replace the text that React manages, which crashes the app
    // when a card is flipped. They would also give away the answers.
    <Html translate="no">
      <Head>
        <meta name="google" content="notranslate" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="mask-icon" href="/safari-pinned-tab.svg" color="#4b83ff" />
        <meta name="msapplication-TileColor" content="#2d89ef" />
        <meta name="theme-color" content={statusBarColors.light} />
        <meta name="application-name" content="Quenti" />
        <meta name="apple-mobile-web-app-title" content="Quenti" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {/* "black-translucent" always has white text, unreadable in light mode */}
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        {/* Stops iOS from turning numbers in terms into phone links */}
        <meta name="format-detection" content="telephone=no" />
      </Head>
      <body
        className={`overflow-x-hidden bg-gray-50 dark:bg-gray-900 ${outfit.variable} ${openSans.variable}`}
      >
        <ColorModeScript initialColorMode={theme.config.initialColorMode} />
        <script
          // Kept in sync after load by common/status-bar-color.tsx
          dangerouslySetInnerHTML={{
            __html: `if(document.documentElement.dataset.theme=="dark")document.querySelector('meta[name="theme-color"]').content="${statusBarColors.dark}"`,
          }}
        />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
};

export default Document;
