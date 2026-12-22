import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'node:fs';
import path from 'node:path';

const fontsDir = path.join(
  process.cwd(),
  'node_modules/@fontsource/newsreader/files'
);
const newsreaderRegular = fs.readFileSync(
  path.join(fontsDir, 'newsreader-latin-400-normal.woff')
);
const newsreaderItalic = fs.readFileSync(
  path.join(fontsDir, 'newsreader-latin-400-italic.woff')
);

const INK = '#e8e6df';
const INK_MID = '#2f2e37';
const LOGO =
  'data:image/svg+xml;base64,' +
  Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="136" height="100" viewBox="0 0 136 100"><path fill="#e8e6df" d="M0 100L46 0L71.76 56L49.76 56L46 47.83L22 100zM60.8 80L82.8 80L92 100L70 100z"/><path fill="#b99bff" d="M44.8 60L102 60L136 68L102 76L37.4 76z"/></svg>'
  ).toString('base64');
const gridBackground = { backgroundColor: '#08080b' };

interface RenderArgs {
  title: string;
  kicker?: string;
}

export async function renderOgPng({ title, kicker }: RenderArgs): Promise<Buffer> {
  const svg = await satori(
    {
      type: 'div',
      props: {
        style: {
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          color: INK,
          fontFamily: 'Newsreader',
          ...gridBackground,
        },
        children: [
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                alignItems: 'center',
                fontSize: '32px',
                letterSpacing: '0.02em',
              },
              children: [
                { type: 'img', props: { src: LOGO, width: 82, height: 60, style: { marginRight: '22px' } } },
                {
                  type: 'span',
                  props: {
                    children: 'Attacking the Algorithm',
                  },
                },
              ],
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                flexDirection: 'column',
                marginTop: 'auto',
                marginBottom: '32px',
              },
              children: [
                kicker
                  ? {
                      type: 'div',
                      props: {
                        style: {
                          fontSize: '28px',
                          fontStyle: 'italic',
                          marginBottom: '20px',
                          color: INK,
                          opacity: 0.75,
                        },
                        children: kicker,
                      },
                    }
                  : null,
                {
                  type: 'div',
                  props: {
                    style: {
                      fontSize: '70px',
                      lineHeight: 1.05,
                      letterSpacing: '-0.02em',
                      maxWidth: '1000px',
                    },
                    children: title,
                  },
                },
              ].filter(Boolean),
            },
          },
          {
            type: 'div',
            props: {
              style: {
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                fontSize: '24px',
                paddingTop: '28px',
                borderTop: `1px solid ${INK_MID}`,
              },
              children: [
                {
                  type: 'span',
                  props: {
                    style: {},
                    children: 'Moses Nueman III',
                  },
                },
                {
                  type: 'span',
                  props: {
                    children: 'attackthealgorithm.com',
                  },
                },
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Newsreader', data: newsreaderRegular, weight: 400, style: 'normal' },
        { name: 'Newsreader', data: newsreaderItalic, weight: 400, style: 'italic' },
      ],
    }
  );

  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } })
    .render()
    .asPng();
  return png;
}
