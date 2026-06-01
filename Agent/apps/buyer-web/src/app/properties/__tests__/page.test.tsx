import { render, screen } from '@testing-library/react';
import PropertiesPage from '../page';

beforeEach(() => {
  global.fetch = jest.fn();
});

afterEach(() => {
  delete (global as any).fetch;
});

test('renders empty state when API returns no data', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({ data: [], total: 0, page: 1, limit: 20 }) });
  const { container } = render(await PropertiesPage({ searchParams: {} }));
  expect(screen.getByText('No properties listed yet.')).toBeInTheDocument();
});

test('renders property cards when API returns properties', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      data: [
        { id: '1', title: 'Luxury Villa', city: 'Mumbai', state: 'Maharashtra', reservePrice: 50000000, type: 'residential' },
        { id: '2', title: 'Commercial Office', city: 'Delhi', state: 'Delhi', reservePrice: 10000000, type: 'commercial' },
      ],
      total: 2, page: 1, limit: 20,
    }),
  });
  render(await PropertiesPage({ searchParams: {} }));
  expect(screen.getByText('Luxury Villa')).toBeInTheDocument();
  expect(screen.getByText('Commercial Office')).toBeInTheDocument();
  expect(screen.getByText('Mumbai, Maharashtra')).toBeInTheDocument();
  expect(screen.getByText('Delhi, Delhi')).toBeInTheDocument();
  expect(screen.getByText(/₹2,00,00,000/)).toBeInTheDocument();
});

test('renders gracefully when fetch throws', async () => {
  (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));
  render(await PropertiesPage({ searchParams: {} }));
  expect(screen.getByText('No properties listed yet.')).toBeInTheDocument();
});
