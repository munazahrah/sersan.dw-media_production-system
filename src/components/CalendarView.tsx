import React, { useState } from "react";
import { OrderGrafis, JadwalShooting } from "../types";
import { formatDateIndo, getOrderStatusBadge } from "../utils/helpers";
import {
  Calendar as CalendarIcon,
  Video,
  Layers,
  Clock,
  MapPin,
  User,
  Sparkles,
  Info,
  Link2,
  ExternalLink,
} from "lucide-react";

const normalizeExternalUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return "";
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (!parsed.hostname || !parsed.hostname.includes(".")) return "";
    return parsed.toString();
  } catch {
    return "";
  }
};

interface CalendarViewProps {
  orders: OrderGrafis[];
  shootingList: JadwalShooting[];
  onSelectDateForNew?: (dateStr: string) => void;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  orders,
  shootingList,
}) => {
  // Calendar state: current date focus (Default to Nov 2026 or current system date)
  const [currentDate, setCurrentDate] = useState(() => new Date(2026, 10, 11)); // Nov 2026
  const [filterType, setFilterType] = useState<"all" | "orders" | "shooting">(
    "all",
  );
  const [viewMode, setViewMode] = useState<"month" | "agenda">("month");

  // Selected event static backdrop modal state
  const [selectedEvent, setSelectedEvent] = useState<{
    type: "order" | "shooting";
    title: string;
    date: string;
    data: OrderGrafis | JadwalShooting;
  } | null>(null);
  const [isStaticPulse, setIsStaticPulse] = useState(false);

  const triggerStaticPulse = () => {
    setIsStaticPulse(true);
    setTimeout(() => setIsStaticPulse(false), 200);
  };

  const openEventDetail = (eventObj: {
    type: "order" | "shooting";
    title: string;
    date: string;
    data: OrderGrafis | JadwalShooting;
  }) => {
    setSelectedEvent(eventObj);
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];

  const systemYear = new Date().getFullYear();
  const startYear = 2026;
  const endYear = Math.max(2032, systemYear + 5, year + 1);
  const yearsList = Array.from(
    { length: endYear - startYear + 1 },
    (_, i) => startYear + i,
  );

  const handleMonthChange = (newMonth: number) => {
    setCurrentDate(new Date(year, newMonth, 1));
  };

  const handleYearChange = (newYear: number) => {
    setCurrentDate(new Date(newYear, month, 1));
  };

  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  // Days in month calculation
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Calendar cells generation (42 cells: 6 weeks x 7 days)
  const calendarCells = [];

  // 1. Previous month trailing days
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const dayNum = daysInPrevMonth - i;
    const prevDate = new Date(year, month - 1, dayNum);
    const pYear = prevDate.getFullYear();
    const pMonth = String(prevDate.getMonth() + 1).padStart(2, "0");
    const pDay = String(dayNum).padStart(2, "0");
    const dateStr = `${pYear}-${pMonth}-${pDay}`;
    calendarCells.push({
      dateStr,
      dayNum,
      isCurrentMonth: false,
    });
  }

  // 2. Current month days
  for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
    calendarCells.push({
      dateStr,
      dayNum,
      isCurrentMonth: true,
      isToday: dateStr === "2026-11-11",
    });
  }

  // 3. Next month leading days
  const remainingCells = 42 - calendarCells.length;
  for (let dayNum = 1; dayNum <= remainingCells; dayNum++) {
    const nextDate = new Date(year, month + 1, dayNum);
    const nYear = nextDate.getFullYear();
    const nMonth = String(nextDate.getMonth() + 1).padStart(2, "0");
    const nDay = String(dayNum).padStart(2, "0");
    const dateStr = `${nYear}-${nMonth}-${nDay}`;
    calendarCells.push({
      dateStr,
      dayNum,
      isCurrentMonth: false,
    });
  }

  // Helper to get events for a date
  const getEventsForDate = (dateStr: string) => {
    const dayOrders =
      filterType === "all" || filterType === "orders"
        ? orders.filter((o) => o.deadline === dateStr)
        : [];

    const dayShooting =
      filterType === "all" || filterType === "shooting"
        ? shootingList.filter((s) => s.tanggal === dateStr)
        : [];

    return {
      orders: dayOrders,
      shooting: dayShooting,
      total: dayOrders.length + dayShooting.length,
    };
  };

  // Agenda items (all events sorted by date)
  const allAgendaItems = [
    ...orders.map((o) => ({
      id: `ord_${o.id}`,
      type: "order" as const,
      date: o.deadline,
      title: o.judul,
      category: o.kategori,
      product: o.produk,
      status: o.status,
      pic: o.dikerjakanOleh,
      data: o,
    })),
    ...shootingList.map((s) => ({
      id: `sht_${s.id}`,
      type: "shooting" as const,
      date: s.tanggal,
      title: s.judul,
      category: "Shooting",
      product: "Jadwal Shooting",
      status: s.status,
      pic: s.picTeam,
      timeInfo: `${s.waktuWIB} WIB / ${s.waktuWITA} WITA`,
      location: s.lokasi,
      data: s,
    })),
  ]
    .filter((item) => {
      if (filterType === "orders") return item.type === "order";
      if (filterType === "shooting") return item.type === "shooting";
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const activeEventData = selectedEvent
    ? selectedEvent.type === "order"
      ? orders.find((o) => o.id === selectedEvent.data.id) || selectedEvent.data
      : shootingList.find((s) => s.id === selectedEvent.data.id) ||
        selectedEvent.data
    : null;

  return (
    <div className="container-fluid px-2 px-md-3 px-lg-4 py-3 py-md-4">
      {/* Top Title & Controls */}
      <div className="card shadow-sm border-0 mb-3 mb-md-4 bg-white">
        <div className="card-body p-2.5 p-md-3">
          <div className="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center justify-content-between gap-2.5 gap-lg-3">
            {/* Title & Navigation & Month/Year Selectors */}
            <div className="d-flex align-items-center flex-wrap gap-2">
              <div className="d-flex align-items-center gap-2 me-1">
                <CalendarIcon size={20} className="text-primary flex-shrink-0" />
                <h5 className="fw-bold mb-0 text-dark d-none d-xl-inline">
                  {monthNames[month]} {year}
                </h5>
              </div>

              {/* Dropdown Pemilih Bulan */}
              <div className="flex-grow-1 flex-sm-grow-0" style={{ minWidth: "125px" }}>
                <select
                  className="form-select form-select-sm fw-semibold"
                  value={month}
                  onChange={(e) => handleMonthChange(Number(e.target.value))}
                  title="Pilih Bulan"
                >
                  {monthNames.map((mName, idx) => (
                    <option key={idx} value={idx}>
                      {mName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dropdown Pemilih Tahun */}
              <div className="flex-grow-1 flex-sm-grow-0" style={{ minWidth: "90px" }}>
                <select
                  className="form-select form-select-sm fw-semibold"
                  value={year}
                  onChange={(e) => handleYearChange(Number(e.target.value))}
                  title="Pilih Tahun"
                >
                  {yearsList.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filter & View Switcher */}
            <div className="d-flex flex-wrap align-items-center justify-content-between justify-content-lg-end gap-2">
              {/* Filter */}
              <div className="btn-group btn-group-sm" role="group">
                <button
                  type="button"
                  className={`btn px-2 px-md-2.5 ${filterType === "all" ? "btn-secondary" : "btn-outline-secondary"}`}
                  onClick={() => setFilterType("all")}
                >
                  Semua Agenda
                </button>
                <button
                  type="button"
                  className={`btn px-2 px-md-2.5 ${filterType === "orders" ? "btn-primary" : "btn-outline-secondary"}`}
                  onClick={() => setFilterType("orders")}
                >
                  Order Grafis
                </button>
                <button
                  type="button"
                  className={`btn px-2 px-md-2.5 ${filterType === "shooting" ? "btn-brown" : "btn-outline-secondary"}`}
                  onClick={() => setFilterType("shooting")}
                >
                  Jadwal Shooting
                </button>
              </div>

              {/* View Switch */}
              <div className="btn-group btn-group-sm">
                <button
                  className={`btn px-2.5 ${viewMode === "month" ? "btn-primary" : "btn-light border"}`}
                  onClick={() => setViewMode("month")}
                >
                  Bulan
                </button>
                <button
                  className={`btn px-2.5 ${viewMode === "agenda" ? "btn-primary" : "btn-light border"}`}
                  onClick={() => setViewMode("agenda")}
                >
                  List Agenda
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Legend / Status indicator bar */}
      <div className="card shadow-sm border-0 mb-3 bg-white">
        <div className="card-body p-2 px-3 small d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-1 text-muted">
            <Sparkles size={14} className="text-warning" />
            <span className="fw-semibold">Petunjuk Kalender:</span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="badge badge-order py-1 px-2 rounded-1">Order</span>
            <span className="badge badge-dikerjakan py-1 px-2 rounded-1">
              Dikerjakan
            </span>
            <span className="badge badge-revisi py-1 px-2 rounded-1">
              Revisi
            </span>
            <span className="badge badge-selesai py-1 px-2 rounded-1">
              Selesai
            </span>
            <span className="badge badge-belum-upload py-1 px-2 rounded-1">
              Belum upload
            </span>
            <span className="badge bg-brown py-1 px-2 rounded-1">
              Jadwal Shooting
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* VIEW 1: GOOGLE CALENDAR STYLE MONTH VIEW                      */}
      {/* ============================================================ */}
      {viewMode === "month" && (
        <div className="card shadow-sm border-0 p-0 overflow-hidden bg-white">
          {/* Day of Week Headers */}
          <div
            className="d-grid text-center py-2 bg-light border-bottom fw-bold text-secondary small"
            style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}
          >
            {dayNames.map((d, i) => (
              <div key={d} className={i === 0 || i === 6 ? "text-danger" : ""}>
                {d}
              </div>
            ))}
          </div>

          {/* 7x6 Calendar Grid */}
          <div className="calendar-grid">
            {calendarCells.map((cell, idx) => {
              const { orders: dayOrders, shooting: dayShooting } =
                getEventsForDate(cell.dateStr);
              return (
                <div
                  key={idx}
                  className={`calendar-cell ${!cell.isCurrentMonth ? "inactive-month" : ""} ${cell.isToday ? "today-cell" : ""}`}
                >
                  {/* Date number */}
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span
                      className={`small fw-bold px-1 rounded ${
                        cell.isToday
                          ? "bg-primary text-white px-1.5 px-md-2 py-0.5 rounded-pill"
                          : cell.isCurrentMonth
                            ? "text-dark"
                            : "text-muted"
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {(dayOrders.length > 0 || dayShooting.length > 0) && (
                      <span
                        className="badge rounded-pill bg-light text-secondary border d-none d-md-inline-block"
                        style={{ fontSize: "0.62rem" }}
                      >
                        {dayOrders.length + dayShooting.length}
                      </span>
                    )}
                  </div>

                  {/* Events list inside cell */}
                  <div
                    className="d-flex flex-column gap-1 overflow-hidden"
                    style={{ maxHeight: "90px" }}
                  >
                    {/* Shooting events first */}
                    {dayShooting.map((s) => (
                      <div
                        key={s.id}
                        className="badge bg-brown text-white text-start text-truncate py-1 px-1.5 cursor-pointer rounded-1 shadow-xs calendar-event-pill"
                        style={{ fontSize: "0.68rem", cursor: "pointer" }}
                        title={`Shooting: ${s.judul} (${s.waktuWIB} WIB)`}
                        onClick={() =>
                          openEventDetail({
                            type: "shooting",
                            title: s.judul,
                            date: s.tanggal,
                            data: s,
                          })
                        }
                      >
                        <Video size={10} className="me-1 inline d-none d-md-inline" />
                        <span>
                          {s.waktuWIB} {s.judul}
                        </span>
                      </div>
                    ))}

                    {/* Order events */}
                    {dayOrders.map((o) => {
                      const b = getOrderStatusBadge(o.status);
                      return (
                        <div
                          key={o.id}
                          className={`badge ${b.bgClass} text-start text-truncate py-1 px-1.5 cursor-pointer rounded-1 shadow-xs calendar-event-pill`}
                          style={{ fontSize: "0.68rem", cursor: "pointer" }}
                          title={`Deadline Order: ${o.judul} [${o.status}]`}
                          onClick={() =>
                            openEventDetail({
                              type: "order",
                              title: o.judul,
                              date: o.deadline,
                              data: o,
                            })
                          }
                        >
                          <Layers size={10} className="me-1 inline d-none d-md-inline" />
                          <span>{o.judul}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* VIEW 2: AGENDA LIST VIEW                                     */}
      {/* ============================================================ */}
      {viewMode === "agenda" && (
        <div className="card shadow-sm border-0">
          <div className="card-header bg-white py-3 border-bottom d-flex justify-content-between align-items-start align-items-sm-center flex-wrap gap-1">
            <h6 className="fw-bold mb-0 text-dark">
              Daftar Agenda Produksi ({allAgendaItems.length})
            </h6>
            <span className="small text-muted">
              Diurutkan berdasarkan tanggal jatuh tempo
            </span>
          </div>

          {/* Mobile Card List (< md) */}
          <div className="d-md-none p-2.5 d-flex flex-column gap-2">
            {allAgendaItems.map((item) => (
              <div key={item.id} className="border rounded-2 p-2.5 bg-light">
                <div className="d-flex align-items-center justify-content-between gap-2 mb-1.5 flex-wrap">
                  {item.type === "order" ? (
                    <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                      <Layers size={11} className="inline me-1" /> Order Grafis
                    </span>
                  ) : (
                    <span className="badge bg-brown-subtle text-brown border border-brown-subtle">
                      <Video size={11} className="inline me-1" /> Jadwal Shooting
                    </span>
                  )}

                  {item.type === "order" ? (
                    (() => {
                      const b = getOrderStatusBadge(
                        (item.data as OrderGrafis).status,
                      );
                      return (
                        <span className={`badge ${b.bgClass}`}>{b.label}</span>
                      );
                    })()
                  ) : (
                    <span
                      className={`badge ${
                        item.status === "Selesai"
                          ? "bg-success"
                          : item.status === "Ditunda"
                            ? "bg-warning text-dark"
                            : "bg-danger"
                      }`}
                    >
                      {item.status}
                    </span>
                  )}
                </div>

                <div className="fw-bold text-dark small mb-1 text-break">
                  {item.title}
                </div>
                <div
                  className="small text-muted mb-2 text-break"
                  style={{ fontSize: "0.78rem" }}
                >
                  {item.data.keterangan || "-"}
                </div>

                <div className="d-flex align-items-end justify-content-between gap-2 pt-2 border-top">
                  <div className="small min-w-0">
                    <div className="fw-semibold text-dark">
                      {formatDateIndo(item.date)}
                    </div>
                    {item.type === "shooting" && "timeInfo" in item && (
                      <div
                        className="text-danger fw-semibold"
                        style={{ fontSize: "0.72rem" }}
                      >
                        <Clock size={11} className="inline me-1" />
                        {item.timeInfo}
                      </div>
                    )}
                    <div
                      className="text-muted text-truncate"
                      style={{ fontSize: "0.74rem" }}
                    >
                      {item.pic ? (
                        <span>
                          <User size={11} className="inline me-1 text-primary" />
                          {item.pic}
                        </span>
                      ) : (
                        <span className="fst-italic">Belum Ditugaskan</span>
                      )}
                    </div>
                  </div>
                  <button
                    className="btn btn-sm btn-outline-secondary bg-white flex-shrink-0"
                    onClick={() =>
                      openEventDetail({
                        type: item.type,
                        title: item.title,
                        date: item.date,
                        data: item.data,
                      })
                    }
                  >
                    <Info size={14} /> Detail
                  </button>
                </div>
              </div>
            ))}
            {allAgendaItems.length === 0 && (
              <div className="text-center py-4 text-muted small">
                Belum ada agenda.
              </div>
            )}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="table-responsive d-none d-md-block">
            <table className="table table-hover align-middle mb-0">
              <thead className="text-center align-middle table-light fs-7 text-uppercase text-secondary">
                <tr>
                  <th style={{ width: "150px" }}>Tanggal & Waktu</th>
                  <th style={{ width: "200px" }}>Tipe Agenda</th>
                  <th>Judul Kegiatan & Keterangan</th>
                  <th style={{ width: "160px" }}>PIC</th>
                  <th style={{ width: "100px" }}>Status</th>
                  <th className="text-center align-middle" style={{ width: "90px" }}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {allAgendaItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="fw-bold text-dark small">
                        {formatDateIndo(item.date)}
                      </div>
                      {item.type === "shooting" && "timeInfo" in item && (
                        <div
                          className="text-danger small fw-semibold"
                          style={{ fontSize: "0.72rem" }}
                        >
                          <Clock size={11} className="inline me-1" />
                          {item.timeInfo}
                        </div>
                      )}
                    </td>
                    <td>
                      {item.type === "order" ? (
                        <span className="badge bg-primary-subtle text-primary border border-primary-subtle">
                          <Layers size={12} className="inline me-1" /> Order
                          Grafis
                        </span>
                      ) : (
                        <span className="bg-brown-subtle text-brown border border-brown-subtle rounded px-2 py-1">
                          <Video size={12} className="inline me-1" /> Jadwal
                          Shooting
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="fw-bold text-dark">{item.title}</div>
                      <div
                        className="small text-muted text-truncate"
                        style={{ maxWidth: "400px" }}
                      >
                        {item.data.keterangan || "-"}
                      </div>
                    </td>
                    <td>
                      <div className="small text-dark fw-medium">
                        {item.pic ? (
                          <span>
                            <User
                              size={12}
                              className="inline me-1 text-primary"
                            />
                            {item.pic}
                          </span>
                        ) : (
                          <span className="text-muted fst-italic">
                            Belum Ditugaskan
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {item.type === "order" ? (
                        (() => {
                          const b = getOrderStatusBadge(
                            (item.data as OrderGrafis).status,
                          );
                          return (
                            <span className={`badge ${b.bgClass}`}>
                              {b.label}
                            </span>
                          );
                        })()
                      ) : (
                        <span
                          className={`badge ${
                            item.status === "Selesai"
                              ? "bg-success"
                              : item.status === "Ditunda"
                                ? "bg-warning text-dark"
                                : "bg-danger"
                          }`}
                        >
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() =>
                          openEventDetail({
                            type: item.type,
                            title: item.title,
                            date: item.date,
                            data: item.data,
                          })
                        }
                      >
                        <Info size={14} /> Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL STATIC BACKDROP: DETAIL AGENDA / EVENT                 */}
      {/* ============================================================ */}
      {selectedEvent && activeEventData && (
        <div
          className={`modal show d-block ${isStaticPulse ? "modal-static" : ""}`}
          tabIndex={-1}
          data-bs-backdrop="static"
          data-bs-keyboard="false"
          style={{ backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1055 }}
          onClick={triggerStaticPulse}
        >
          <div
            className="modal-dialog modal-dialog-centered modal-lg mx-2 mx-sm-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content shadow border-0">
              <div className="modal-header bg-light border-bottom text-dark flex-wrap gap-2">
                <div>
                  <span
                    className={`badge ${selectedEvent.type === "order" ? "bg-primary" : "btn-brown"} me-2`}
                  >
                    {selectedEvent.type === "order"
                      ? "Order Grafis"
                      : "Jadwal Shooting"}
                  </span>
                  <h6 className="modal-title fw-bold d-inline">
                    {selectedEvent.title}
                  </h6>
                </div>
              </div>

              <div className="modal-body p-3 p-md-4">
                <div className="mb-3">
                  <span className="text-muted small d-block">Tanggal:</span>
                  <strong className="text-dark fs-6">
                    {formatDateIndo(selectedEvent.date)}
                  </strong>
                </div>

                {selectedEvent.type === "shooting" &&
                  (() => {
                    const s = activeEventData as JadwalShooting;
                    return (
                      <>
                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <div className="p-2 border rounded bg-light">
                              <span className="text-muted small d-block">
                                Waktu Barat:
                              </span>
                              <strong className="text-danger">
                                {s.waktuWIB} WIB
                              </strong>
                            </div>
                          </div>
                          <div className="col-6">
                            <div className="p-2 border rounded bg-light">
                              <span className="text-muted small d-block">
                                Waktu Tengah:
                              </span>
                              <strong className="text-warning-emphasis">
                                {s.waktuWITA} WITA
                              </strong>
                            </div>
                          </div>
                        </div>
                        <div className="mb-3">
                          <span className="text-muted small d-block">
                            Lokasi:
                          </span>
                          <div className="d-flex align-items-center gap-1 text-dark">
                            <MapPin size={14} className="text-danger" />
                            <span>{s.lokasi || "-"}</span>
                          </div>
                        </div>
                        <div className="mb-3">
                          <span className="text-muted small d-block">
                            PIC Tim:
                          </span>
                          <div className="fw-semibold text-dark">
                            {s.picTeam || "-"}
                          </div>
                        </div>
                      </>
                    );
                  })()}

                {selectedEvent.type === "order" &&
                  (() => {
                    const o = activeEventData as OrderGrafis;
                    const b = getOrderStatusBadge(o.status);
                    return (
                      <>
                        <div className="row g-2 mb-3">
                          <div className="col-6">
                            <span className="text-muted small d-block">
                              Produk:
                            </span>
                            <span className="badge bg-light text-primary border">
                              {o.produk}
                            </span>
                          </div>
                          <div className="col-6">
                            <span className="text-muted small d-block">
                              Status:
                            </span>
                            <span className={`badge ${b.bgClass}`}>
                              {b.label}
                            </span>
                          </div>
                        </div>
                        <div className="mb-3">
                          <span className="text-muted small d-block">
                            Dikerjakan Oleh:
                          </span>
                          <strong className="text-primary">
                            {o.dikerjakanOleh || "(Masih kosong)"}
                          </strong>
                        </div>
                        <div className="mb-3">
                          <span className="text-muted small d-block">
                            Perusahaan Pemesan:
                          </span>
                          <div className="fw-semibold text-dark">
                            {o.namaPerusahaan}
                          </div>
                        </div>
                      </>
                    );
                  })()}

                <div className="mb-3">
                  <span className="text-muted small d-block">Keterangan:</span>
                  <div className="p-2 bg-light border rounded small text-secondary">
                    {activeEventData.keterangan || "Tidak ada catatan."}
                  </div>
                </div>

                {/* Tampilan Langsung Hasil Input Link Video di Detail Deadline / Agenda */}
                {(() => {
                  const rawClientVideoUrl =
                    "clientVideoUrl" in activeEventData
                      ? activeEventData.clientVideoUrl || ""
                      : "";
                  const savedHref = normalizeExternalUrl(rawClientVideoUrl);
                  return (
                    <div className="mb-0">
                      <span className="text-muted small d-block mb-1">
                        Link Video:
                      </span>
                      {savedHref ? (
                        <div className="p-2.5 bg-light border rounded">
                          <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <a
                              href={savedHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="small text-primary text-break fw-medium d-inline-flex align-items-center gap-1"
                            >
                              <Link2 size={13} className="flex-shrink-0" />
                              <span>{savedHref}</span>
                            </a>
                            <a
                              href={savedHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-primary btn-sm py-1 px-2.5 fw-semibold d-inline-flex align-items-center gap-1"
                            >
                              <ExternalLink size={13} />
                              <span>Buka Link Video</span>
                            </a>
                          </div>
                          <div className="form-text small text-muted mt-1">
                            Tautan video di pastikan akses tidak diprivasi agar dapat dibuka Admin.
                          </div>
                        </div>
                      ) : (
                        <div className="p-2 bg-light border rounded small text-muted fst-italic">
                          Tidak ada link video yang diunggah klien.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div className="modal-footer bg-light">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedEvent(null)}
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};