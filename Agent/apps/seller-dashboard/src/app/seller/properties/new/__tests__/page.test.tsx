import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NewPropertyPage from '../page';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  usePathname: () => '/seller/properties/new',
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  global.fetch = jest.fn();
  const store: Record<string, string> = { accessToken: 'seller-token' };
  const localStorageMock = {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => { store[key] = value; }),
    removeItem: jest.fn((key: string) => { delete store[key]; }),
    clear: jest.fn(() => { Object.keys(store).forEach(k => delete store[k]); }),
  };
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });
});

afterEach(() => {
  delete (global as any).fetch;
});

function getInputs(container: HTMLElement) {
  const inputs = container.querySelectorAll('input, textarea, select');
  const textInputs = container.querySelectorAll('input[type="text"], input[type="number"]');
  return {
    title: textInputs[0],
    reservePrice: container.querySelector('input[type="number"]'),
    address: textInputs[1],
    city: textInputs[2],
    state: textInputs[3],
    pincode: textInputs[4],
  };
}

test('renders all required fields', () => {
  const { container } = render(<NewPropertyPage />);
  expect(container.querySelector('input[type="number"]')).toBeInTheDocument();
  expect(screen.getByLabelText('Title')).toBeInTheDocument();
  expect(screen.getByLabelText('Type')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /save property/i })).toBeInTheDocument();
});

test('reads accessToken from localStorage and includes Authorization header', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
  const { container } = render(<NewPropertyPage />);
  await userEvent.type(screen.getByLabelText('Title'), 'Test Property');
  await userEvent.type(screen.getByLabelText('Address'), '123 Main St');
  await userEvent.type(screen.getByLabelText('City'), 'Mumbai');
  await userEvent.type(screen.getByLabelText('State'), 'Maharashtra');
  await userEvent.type(screen.getByLabelText('Pincode'), '400001');
  await userEvent.type(container.querySelector('input[type="number"]')!, '5000000');
  await userEvent.click(screen.getByRole('button', { name: /save property/i }));
  await waitFor(() => {
    expect(localStorage.getItem).toHaveBeenCalledWith('accessToken');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/properties'),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer seller-token' }),
      }),
    );
  });
});

test('redirects to /seller/properties on successful submit', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: true, json: async () => ({}) });
  const { container } = render(<NewPropertyPage />);
  await userEvent.type(screen.getByLabelText('Title'), 'Test Property');
  await userEvent.type(screen.getByLabelText('Address'), '123 Main St');
  await userEvent.type(screen.getByLabelText('City'), 'Mumbai');
  await userEvent.type(screen.getByLabelText('State'), 'Maharashtra');
  await userEvent.type(screen.getByLabelText('Pincode'), '400001');
  await userEvent.type(container.querySelector('input[type="number"]')!, '5000000');
  await userEvent.click(screen.getByRole('button', { name: /save property/i }));
  await waitFor(() => {
    expect(mockPush).toHaveBeenCalledWith('/seller/properties');
  });
});

test('displays error message when API returns an error', async () => {
  (fetch as jest.Mock).mockResolvedValueOnce({ ok: false, json: async () => ({ message: 'Validation failed' }) });
  const { container } = render(<NewPropertyPage />);
  await userEvent.type(screen.getByLabelText('Title'), 'Bad Property');
  await userEvent.type(screen.getByLabelText('Address'), '123');
  await userEvent.type(screen.getByLabelText('City'), 'Mumbai');
  await userEvent.type(screen.getByLabelText('State'), 'Maharashtra');
  await userEvent.type(screen.getByLabelText('Pincode'), '400001');
  await userEvent.type(container.querySelector('input[type="number"]')!, '100');
  await userEvent.click(screen.getByRole('button', { name: /save property/i }));
  await waitFor(() => {
    expect(screen.getByText('Validation failed')).toBeInTheDocument();
  });
});

test('Save button shows Saving... while request is in flight', async () => {
  let resolvePromise: any;
  (fetch as jest.Mock).mockReturnValue(new Promise((resolve) => { resolvePromise = resolve; }));
  const { container } = render(<NewPropertyPage />);
  await userEvent.type(screen.getByLabelText('Title'), 'Test');
  await userEvent.type(screen.getByLabelText('Address'), '123');
  await userEvent.type(screen.getByLabelText('City'), 'Mumbai');
  await userEvent.type(screen.getByLabelText('State'), 'Maharashtra');
  await userEvent.type(screen.getByLabelText('Pincode'), '400001');
  await userEvent.type(container.querySelector('input[type="number"]')!, '1000');
  await userEvent.click(screen.getByRole('button', { name: /save property/i }));
  expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
  resolvePromise({ ok: true, json: async () => ({}) });
});
