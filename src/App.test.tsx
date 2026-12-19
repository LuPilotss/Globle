import { render, screen } from '@testing-library/react';
import App from './App';

describe('App', () => {
  it('renders the Globle heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /globle/i })).toBeInTheDocument();
  });
});
