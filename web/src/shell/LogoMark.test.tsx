import { render } from '@testing-library/react';
import { LogoMark } from './LogoMark';
import { PLATE, STEM } from './logoMark';

function renderMark() {
  const svg = render(<LogoMark />).container.querySelector('svg');
  if (!svg) throw new Error('LogoMark rendered no svg');
  return svg;
}

describe('LogoMark', () => {
  it('BRAND-1: draws a rounded stem and a weight-plate ring on a 32 grid', () => {
    const svg = renderMark();

    expect(svg).toHaveAttribute('viewBox', '0 0 32 32');
    const stem = svg.querySelector('rect');
    expect(stem).toHaveAttribute('x', String(STEM.x));
    expect(stem).toHaveAttribute('y', String(STEM.y));
    expect(stem).toHaveAttribute('width', String(STEM.width));
    expect(stem).toHaveAttribute('height', String(STEM.height));
    expect(stem).toHaveAttribute('rx', String(STEM.width / 2));
    const plate = svg.querySelector('circle');
    expect(plate).toHaveAttribute('cx', String(PLATE.cx));
    expect(plate).toHaveAttribute('cy', String(PLATE.cy));
    expect(plate).toHaveAttribute('r', String(PLATE.r));
    expect(plate).toHaveAttribute('stroke-width', String(PLATE.thickness));
    expect(plate).toHaveAttribute('fill', 'none');
  });

  it('BRAND-2: takes its colours from the theme tokens, never fixed colours', () => {
    const svg = renderMark();

    expect(svg.querySelector('rect')).toHaveAttribute('fill', 'currentColor');
    expect(svg.querySelector('circle')).toHaveAttribute('stroke', 'var(--color-accent)');
    expect(svg.outerHTML).not.toMatch(/#[0-9a-f]{3,6}/i);
  });

  it('BRAND-4: is decoration for screen readers', () => {
    expect(renderMark()).toHaveAttribute('aria-hidden', 'true');
  });
});
