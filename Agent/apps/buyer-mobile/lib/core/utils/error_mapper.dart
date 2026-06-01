String mapApiError(dynamic error) {
  if (error == null) return 'An unexpected error occurred';

  final msg = error.toString();

  if (msg.contains('401')) return 'Session expired. Please login again.';
  if (msg.contains('403')) return 'You do not have permission to perform this action.';
  if (msg.contains('404')) return 'The requested resource was not found.';
  if (msg.contains('409')) return 'This action conflicts with the current state.';
  if (msg.contains('422')) return 'Please check your input and try again.';
  if (msg.contains('429')) return 'Too many requests. Please wait and try again.';
  if (msg.contains('SocketException') || msg.contains('Connection refused')) {
    return 'Unable to connect to server. Check your internet connection.';
  }

  return msg;
}
