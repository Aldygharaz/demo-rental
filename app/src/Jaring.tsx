import { Component, type ReactNode } from "react";

/** Kalau bagian 3D gagal, sisa halaman tetap jalan. */
export class Jaring extends Component<{ children: ReactNode; onGagal?: () => void }, { gagal: boolean }> {
  state = { gagal: false };
  static getDerivedStateFromError = () => ({ gagal: true });
  componentDidCatch() { this.props.onGagal?.(); }
  render() { return this.state.gagal ? null : this.props.children; }
}
