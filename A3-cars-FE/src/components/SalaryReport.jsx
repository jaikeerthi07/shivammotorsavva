import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaMoneyBillWave, FaFilter } from "react-icons/fa";

const SalaryReport = () => {
  const [data, setData] = useState([]);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const token = localStorage.getItem("token");

  const api = axios.create({
    baseURL: `${(process.env.REACT_APP_API_URL !== undefined ? process.env.REACT_APP_API_URL : (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' ? window.location.origin : 'http://localhost:5000'))}/`,
    headers: {
      Authorization: token ? `Bearer ${token}` : "",
    },
  });

  const fetchSalary = async () => {
    try {
      const res = await api.get(
        `/salary-report?month=${month}&year=${year}`
      );
      setData(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSalary();
  }, []);

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.titleWrap}>
          <FaMoneyBillWave />
          <h2>Salary Report</h2>
        </div>
      </div>

      {/* Filters */}
      <div style={styles.card}>
        <div style={styles.filterWrap}>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            style={styles.input}
          >
            {[...Array(12)].map((_, i) => (
              <option key={i} value={i + 1}>
                {new Date(0, i).toLocaleString("default", {
                  month: "long",
                })}
              </option>
            ))}
          </select>

          <input
            type="number"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            style={styles.input}
          />

          <button style={styles.primaryBtn} onClick={fetchSalary}>
            <FaFilter /> Filter
          </button>
        </div>
      </div>

      {/* Table */}
      <div style={styles.card}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>S.NO</th>
              <th style={styles.th}>EMPLOYEE</th>
              <th style={styles.th}>TYPE</th>
              <th style={styles.th}>PRESENT</th>
              <th style={styles.th}>ABSENT</th>
              {/* <th style={styles.th}>WEEK OFF</th>
              <th style={styles.th}>HOLIDAYS</th>
              <th style={styles.th}>PAID DAYS</th> */}
              <th style={styles.th}>LEAVE</th>
              <th style={styles.th}>DEDUCTION DAYS</th>
              <th style={styles.th}>DEDUCTION</th>
              <th style={styles.th}>SALARY</th>
            </tr>
          </thead>

          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan="9" style={styles.empty}>
                  No data found
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr key={index}>
                  <td style={styles.td}>{index + 1}</td>
                  <td style={styles.td}>{row.name}</td>
                  <td style={styles.td}>{row.salary_type}</td>

                  <td style={{ ...styles.td, color: "#22c55e" }}>
                    {row.present_days}
                  </td>

                  <td style={{ ...styles.td, color: "#ef4444" }}>
                    {row.absent_days}
                  </td>

                  {/* <td style={{ ...styles.td, color: "#f59e0b" }}>
                    {row.weekly_offs}
                  </td>

                  <td style={styles.td}>{row.holidays}</td>
                  <td style={styles.td}>{row.paid_days}</td> */}
                  <td style={{ ...styles.td, color: "#f59e0b" }}>
  {row.leave_days}
</td>

<td style={styles.td}>
  {row.deduction_days}
</td>

<td style={{ ...styles.td, color: "#ef4444" }}>
  ₹ {row.deduction_amount}
</td>
<td style={{ ...styles.td, whiteSpace: "nowrap" }}>
  ₹ {row.salary}
</td>                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const styles = {
  container: {
    padding: "30px",
    background: "#0b1026",
    minHeight: "100vh",
    color: "#fff",
  },

  header: {
    marginBottom: "20px",
  },

  titleWrap: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "22px",
    fontWeight: "600",
  },

  card: {
    background: "#151a3a",
    padding: "20px",
    borderRadius: "12px",
    marginBottom: "20px",
    border: "1px solid rgba(255,255,255,0.08)",
  },

  filterWrap: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },

  input: {
    padding: "10px",
    borderRadius: "6px",
    border: "1px solid #2a2f4a",
    background: "#0f132e",
    color: "#fff",
  },

  primaryBtn: {
    background: "#3b82f6",
    border: "none",
    padding: "10px 16px",
    borderRadius: "6px",
    color: "#fff",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    gap: "6px",
  },

  table: {
    width: "100%",
    borderCollapse: "collapse",
  },

  th: {
    textAlign: "left",
    padding: "12px",
    color: "#9ca3af",
    borderBottom: "1px solid #2a2f4a",
  },

  td: {
    padding: "14px 12px",
    borderBottom: "1px solid #1f254a",
  },

  empty: {
    textAlign: "center",
    padding: "20px",
    color: "#aaa",
  },
};

export default SalaryReport;