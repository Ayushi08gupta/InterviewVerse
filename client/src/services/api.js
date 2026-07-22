import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  withCredentials: true
});


// AUTH APIs
export const authAPI = {

  register: (data) =>
    api.post("/auth/register", data),

  login: (data) =>
    api.post("/auth/login", data),

  logout: () =>
    api.post("/auth/logout"),

  forgotPassword: (data) =>
    api.post("/auth/forgot-password", data),

  resetPassword: (data) =>
    api.post("/auth/reset-password", data)
};



// USER APIs
export const userAPI = {

  getProfile: () =>
    api.get("/users/profile"),

  updateProfile: (data) =>
    api.put("/users/profile", data),

  changePassword: (data) =>
    api.put("/users/change-password", data)

};



// RESUME APIs
export const resumeAPI = {

  getMy: () =>
    api.get("/resumes/my"),

  upload: (formData) =>
    api.post("/resumes", formData, {
      headers:{
        "Content-Type":"multipart/form-data"
      }
    })

};



// INTERVIEW APIs
export const interviewAPI = {

  create: (data) =>
    api.post("/interviews", data),

  getAll: () =>
    api.get("/interviews"),

  getById:(id)=>
    api.get(`/interviews/${id}`),

  start:(id)=>
    api.patch(`/interviews/${id}/start`),

  submitAnswer:(id,data)=>
    api.post(`/interviews/${id}/answer`,data),

  complete:(id)=>
    api.patch(`/interviews/${id}/complete`)

};



// REPORT APIs
export const reportAPI = {

  getAll: (params) =>
    api.get("/reports", { params }),

  getById: (id) =>
    api.get(`/reports/${id}`),

  download: (id) =>
    api.get(`/reports/${id}/download`, { responseType: 'arraybuffer' })

};



// ANALYTICS APIs
export const analyticsAPI = {

  dashboard:() =>
    api.get("/analytics/dashboard")

};



// ADMIN APIs
export const adminAPI = {

  dashboard:() =>
    api.get("/admin/dashboard")

};


export default api;