import { render, screen } from '@testing-library/react';
import AdminDashboardPage from '../page';

test('renders all 6 stat cards', () => {
  render(<AdminDashboardPage />);
  expect(screen.getByText('Total Users')).toBeInTheDocument();
  expect(screen.getByText('Total Properties')).toBeInTheDocument();
  expect(screen.getByText('Active Auctions')).toBeInTheDocument();
  expect(screen.getByText('Pending KYC')).toBeInTheDocument();
  expect(screen.getByText('Open Disputes')).toBeInTheDocument();
  expect(screen.getByText('Revenue')).toBeInTheDocument();
});

test('StatCard renders title and value correctly', () => {
  render(<AdminDashboardPage />);
  expect(screen.getByText('Total Users').closest('div')?.querySelector('p')?.textContent).toBe('0');
  expect(screen.getByText('Revenue').closest('div')?.querySelector('p')?.textContent).toBe('₹0');
});
