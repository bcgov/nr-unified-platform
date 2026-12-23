import { render, screen } from '@testing-library/react';
import { PlatformTitle } from './PlatformTitle';

it('renders the platform title', () => {
  render(<PlatformTitle />);
  expect(screen.getByText('Environmental Protection Platform')).toBeInTheDocument();
});
