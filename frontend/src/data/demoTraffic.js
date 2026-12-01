/**
 * Polaris NIDS — Pre-packaged Demo Network Traffic
 * 10 representative network connections across all attack categories.
 */

export const DEMO_TRAFFIC_RECORDS = [
  // 1. Normal HTTP connection
  {
    duration: 0, protocol_type: "tcp", service: "http", flag: "SF",
    src_bytes: 215, dst_bytes: 450, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 1, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 1, srv_count: 1, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.0,
    dst_host_count: 30, dst_host_srv_count: 255, dst_host_same_srv_rate: 1.0,
    dst_host_diff_srv_rate: 0.0, dst_host_same_src_port_rate: 0.03, dst_host_srv_diff_host_rate: 0.04,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 2. Neptune DoS (SYN flood on private service)
  {
    duration: 0, protocol_type: "tcp", service: "private", flag: "S0",
    src_bytes: 0, dst_bytes: 0, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 240, srv_count: 18, serror_rate: 1.0, srv_serror_rate: 1.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 0.08, diff_srv_rate: 0.06, srv_diff_host_rate: 0.0,
    dst_host_count: 255, dst_host_srv_count: 18, dst_host_same_srv_rate: 0.07,
    dst_host_diff_srv_rate: 0.07, dst_host_same_src_port_rate: 0.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 1.0, dst_host_srv_serror_rate: 1.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 3. Normal DNS Query (domain_u)
  {
    duration: 0, protocol_type: "udp", service: "domain_u", flag: "SF",
    src_bytes: 44, dst_bytes: 130, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 85, srv_count: 165, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.01,
    dst_host_count: 255, dst_host_srv_count: 255, dst_host_same_srv_rate: 1.0,
    dst_host_diff_srv_rate: 0.0, dst_host_same_src_port_rate: 0.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 4. Smurf DoS (ICMP echo amplification)
  {
    duration: 0, protocol_type: "icmp", service: "ecr_i", flag: "SF",
    src_bytes: 1032, dst_bytes: 0, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 511, srv_count: 511, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.0,
    dst_host_count: 255, dst_host_srv_count: 255, dst_host_same_srv_rate: 1.0,
    dst_host_diff_srv_rate: 0.0, dst_host_same_src_port_rate: 1.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 5. Satan Probe (Port scan across multiple ports)
  {
    duration: 0, protocol_type: "tcp", service: "other", flag: "REJ",
    src_bytes: 0, dst_bytes: 0, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 480, srv_count: 1, serror_rate: 0.05, srv_serror_rate: 0.0, rerror_rate: 0.95,
    srv_rerror_rate: 1.0, same_srv_rate: 0.0, diff_srv_rate: 1.0, srv_diff_host_rate: 0.0,
    dst_host_count: 255, dst_host_srv_count: 1, dst_host_same_srv_rate: 0.0,
    dst_host_diff_srv_rate: 0.96, dst_host_same_src_port_rate: 0.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.05, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.95,
    dst_host_srv_rerror_rate: 1.0
  },
  // 6. Normal SMTP Email transmission
  {
    duration: 1, protocol_type: "tcp", service: "smtp", flag: "SF",
    src_bytes: 1250, dst_bytes: 340, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 1, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 1, srv_count: 2, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 1.0,
    dst_host_count: 110, dst_host_srv_count: 140, dst_host_same_srv_rate: 0.75,
    dst_host_diff_srv_rate: 0.04, dst_host_same_src_port_rate: 0.01, dst_host_srv_diff_host_rate: 0.01,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 7. Guess Password (R2L telnet brute-force)
  {
    duration: 1, protocol_type: "tcp", service: "telnet", flag: "SF",
    src_bytes: 128, dst_bytes: 174, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 1, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 1, srv_count: 1, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.0,
    dst_host_count: 255, dst_host_srv_count: 255, dst_host_same_srv_rate: 1.0,
    dst_host_diff_srv_rate: 0.0, dst_host_same_src_port_rate: 0.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.01, dst_host_srv_serror_rate: 0.01, dst_host_rerror_rate: 0.02,
    dst_host_srv_rerror_rate: 0.02
  },
  // 8. Buffer Overflow (U2R root exploit attempt)
  {
    duration: 8, protocol_type: "tcp", service: "ftp", flag: "SF",
    src_bytes: 220, dst_bytes: 688, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 4, num_failed_logins: 0, logged_in: 1, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 4, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 1, srv_count: 1, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.0,
    dst_host_count: 53, dst_host_srv_count: 27, dst_host_same_srv_rate: 0.51,
    dst_host_diff_srv_rate: 0.08, dst_host_same_src_port_rate: 0.02, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 9. IP Sweep (ICMP ping sweep)
  {
    duration: 0, protocol_type: "icmp", service: "eco_i", flag: "SF",
    src_bytes: 18, dst_bytes: 0, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 0, num_failed_logins: 0, logged_in: 0, num_compromised: 0, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 1, srv_count: 14, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 1.0,
    dst_host_count: 2, dst_host_srv_count: 98, dst_host_same_srv_rate: 1.0,
    dst_host_diff_srv_rate: 0.0, dst_host_same_src_port_rate: 1.0, dst_host_srv_diff_host_rate: 0.5,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.0,
    dst_host_srv_rerror_rate: 0.0
  },
  // 10. Back DoS (Apache web server exhaustion)
  {
    duration: 0, protocol_type: "tcp", service: "http", flag: "SF",
    src_bytes: 54540, dst_bytes: 8314, land: 0, wrong_fragment: 0, urgent: 0,
    hot: 2, num_failed_logins: 0, logged_in: 1, num_compromised: 1, root_shell: 0,
    su_attempted: 0, num_root: 0, num_file_creations: 0, num_shells: 0,
    num_access_files: 0, num_outbound_cmds: 0, is_host_login: 0, is_guest_login: 0,
    count: 4, srv_count: 24, serror_rate: 0.0, srv_serror_rate: 0.0, rerror_rate: 0.0,
    srv_rerror_rate: 0.0, same_srv_rate: 1.0, diff_srv_rate: 0.0, srv_diff_host_rate: 0.08,
    dst_host_count: 255, dst_host_srv_count: 250, dst_host_same_srv_rate: 0.98,
    dst_host_diff_srv_rate: 0.01, dst_host_same_src_port_rate: 0.0, dst_host_srv_diff_host_rate: 0.0,
    dst_host_serror_rate: 0.0, dst_host_srv_serror_rate: 0.0, dst_host_rerror_rate: 0.06,
    dst_host_srv_rerror_rate: 0.06
  }
];
