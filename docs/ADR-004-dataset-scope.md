# ADR-004: Dataset-Only Scope (No Live Packet Capture)

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context
A production Network Intrusion Detection System often operates on raw promiscuous NIC traffic (e.g. via libpcap, PF_RING, or DPDK). However, kernel-level packet capture requires elevated root/administrator privileges, complex flow reassembly engines, and dedicated network interfaces, which falls outside the scope of an educational/research ML prototype.

## Decision
The system operates strictly on **connection-level records** from the NSL-KDD benchmark dataset. Live traffic is simulated via a dedicated simulation stream (`/api/v1/feed/start`) replay engine rather than physical promiscuous packet capture.

## Consequences
### Positive
- Cross-platform portability across Windows, Linux, and macOS without requiring kernel drivers or raw socket privileges.
- Standardized, repeatable benchmarks for measuring Detection Rate, False Alarm Rate, Accuracy, and F1 scores.
- Safe, non-invasive deployment in development and containerized environments.

### Negative
- Does not inspect live raw OSI layer 2/3 packets on the local wire.
