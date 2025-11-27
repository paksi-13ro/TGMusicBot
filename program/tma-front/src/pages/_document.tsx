import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html>

      <Head>
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1, user-scalable=no, minimal-ui"
      />


        <script src="https://telegram.org/js/telegram-web-app.js" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
