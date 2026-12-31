import ipaddr from "ipaddr.js";

/**
 * Whose sign-ins are counted together. A home gets a whole /64 of IPv6, so counting single
 * addresses would not limit anybody there.
 */
export const clientAddressOf = (header = "") => {
  if (!ipaddr.isValid(header)) {
    return "unknown";
  }
  const address = ipaddr.process(header);
  return address.kind() === "ipv6"
    ? ipaddr.IPv6.networkAddressFromCIDR(`${address.toString()}/64`).toString()
    : address.toString();
};
