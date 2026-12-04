import React, { useState } from "react";
import { User } from "../types";
import { StorageService } from "../data/storage";
import {
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  CircleChevronRight,
} from "lucide-react";

interface LoginViewProps {
  allUsers?: User[];
  onLogin: (user: User) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      const res = await StorageService.login(username.trim(), password);
      if (!res.success || !res.user) {
        setErrorMsg(res.message || "Username atau password salah.");
        return;
      }
      onLogin(res.user);
    } catch (err) {
      console.error("Login error:", err);
      setErrorMsg("Gagal terhubung ke server database.");
    } finally {
      setIsLoading(false);
    }
  };

  const logoModules = import.meta.glob("../asset/logo.png", {
    eager: true,
    import: "default",
  }) as Record<string, string>;
  const LOGO_URL = logoModules["../asset/logo.png"] || "";

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center bg-light py-5 px-3">
      <div
        className="card border shadow-sm bg-white"
        style={{ maxWidth: "430px", width: "100%" }}
      >
        <div className="card-header bg-white border-bottom p-4 text-center">
          <div className="d-inline-flex align-items-center justify-content-center gap-3 mb-1">
            {LOGO_URL && (
              <div
                className="d-flex align-items-center justify-content-center flex-shrink-0"
                style={{ width: "40px", height: "40px" }}
              >
                <img
                  src={LOGO_URL}
                  alt="Logo SERSAN.DW MEDIA"
                  className="w-100 h-100 object-fit-contain"
                  style={{ transform: "scale(4.0)" }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="card-body p-4">
          <div className="text-center mb-4">
            <h5 className="fw-bold text-dark mb-1">Masuk ke akun anda</h5>
            <p className="text-muted small mb-0">Input Username dan Password</p>
          </div>

          {errorMsg && (
            <div className="alert alert-danger py-2 small mb-3">{errorMsg}</div>
          )}

          <form onSubmit={handleManualLogin}>
            <div className="mb-3">
              <label className="form-label small text-dark fw-semibold">
                Username
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light text-muted">
                  <UserIcon size={16} />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                  required
                  autoFocus
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label small text-dark fw-semibold">
                Password
              </label>
              <div className="input-group">
                <span className="input-group-text bg-light text-muted">
                  <Lock size={16} />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  required
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  disabled={isLoading}
                  title={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="btn btn-primary w-100 fw-bold py-2 d-flex align-items-center justify-content-center gap-2"
            >
              <span>{isLoading ? "Memverifikasi..." : "Sign in"}</span>
              {!isLoading && <CircleChevronRight size={18} />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
