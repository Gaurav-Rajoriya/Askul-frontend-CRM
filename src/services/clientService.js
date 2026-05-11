import API from "./api";

export const getClients = ()=> API.get("/clients");

export const getMyClients = ()=> API.get("/clients/my");

export const addClient = (data)=> API.post("/clients/add",data);

export const updateStatus = (id,data)=> API.put(`/clients/status/${id}`,data);