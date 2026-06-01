import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/network/api_client.dart';
import '../../core/widgets/app_text_field.dart';
import '../../core/widgets/app_button.dart';

class PaymentScreen extends ConsumerStatefulWidget {
  final String? auctionId;
  final String? type;

  const PaymentScreen({super.key, this.auctionId, this.type = 'deposit'});

  @override
  ConsumerState<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends ConsumerState<PaymentScreen> {
  final _amountController = TextEditingController();
  bool _loading = false;

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _createOrder() async {
    final amount = double.tryParse(_amountController.text);
    if (amount == null || amount <= 0) return;

    setState(() => _loading = true);
    try {
      final api = ref.read(apiClientProvider);
      final order = await api.post('/payments/create-order', body: {
        'type': widget.type,
        'amount': (amount * 100).toInt(),
        if (widget.auctionId != null) 'auctionId': widget.auctionId,
      });

      if (!mounted) return;

      // Razorpay checkout placeholder: In production, use razorpay_flutter SDK
      // to open the checkout with order['orderId'] and order['key'].
      // After payment: POST /payments/verify with razorpayOrderId, razorpayPaymentId, razorpaySignature
      showDialog(
        context: context,
        builder: (_) => AlertDialog(
          title: const Text('Payment'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Order ID: ${order['orderId']}'),
              Text('Amount: ₹${(order['amount'] as num? ?? 0) / 100}'),
              Text('Key: ${order['key']}'),
              const SizedBox(height: 16),
              const Text('Razorpay checkout will open here in production.', style: TextStyle(fontStyle: FontStyle.italic, color: Colors.grey)),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () {
                Navigator.of(context).pop();
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Payment verification placeholder')));
              },
              child: const Text('Simulate Payment'),
            ),
          ],
        ),
      );
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Error: $e')));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.type == 'deposit' ? 'Pay Deposit' : 'Make Payment')),
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AppTextField(
              label: 'Amount (₹)',
              controller: _amountController,
              keyboardType: TextInputType.number,
              prefixIcon: const Icon(Icons.currency_rupee),
            ),
            const SizedBox(height: 16),
            Text('Razorpay integration: secure payment via UPI, Cards, Netbanking.', style: TextStyle(color: Colors.grey[600], fontSize: 12)),
            const SizedBox(height: 24),
            AppButton(label: widget.type == 'deposit' ? 'Pay Deposit' : 'Proceed to Pay', loading: _loading, onPressed: _createOrder),
          ],
        ),
      ),
    );
  }
}
