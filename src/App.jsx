import { BrowserRouter, Routes, Route } from "react-router-dom"
import ProtectedRoute from "./routes/ProtectedRoute"
import AddClient from "./pages/AddClient"
import Login from "./pages/Login"
import AdminDashboard from "./pages/AdminDashboard"
import SalesDashboard from "./pages/SalesDashboard"
import Clients from "./pages/Clients"
import Followups from "./components/Followups"
import EditClient from "./components/EditClient"
import SalesTeam from "./pages/SalesTeam"
import Reports from "./pages/Reports"
import MyClients from "./pages/MyClients"
import ClientDetail from "./pages/ClientDetail"
import CallHistory from "./pages/CallHistory"
import  ExotelTeam  from "./pages/ExotelTeam"
import  IncomingCalls  from "./pages/IncomingCalls"

function App(){

return(



<Routes>

<Route path="/" element={<Login/>}/>

<Route
 path="/admin-dashboard"
 element={
  <ProtectedRoute>
   <AdminDashboard/>
  </ProtectedRoute>
 }
/>

<Route
 path="/sales-dashboard"
 element={
  <ProtectedRoute>
   <SalesDashboard/>
  </ProtectedRoute>
 }
/>

<Route path="/my-clients" element={
     <ProtectedRoute>
        <MyClients/>
     </ProtectedRoute>
    }/>

<Route
 path="/clients"
 element={
  <ProtectedRoute>
   <Clients/>
  </ProtectedRoute>
 }
/>

<Route
 path="/followups"
 element={
  <ProtectedRoute>
   <Followups/>
  </ProtectedRoute>
 }
/>

<Route path="/sales-team" element={
     <ProtectedRoute>
        <SalesTeam/>
     </ProtectedRoute>
    }/>

<Route path="/add-client" element={<AddClient/>}/>
<Route path="/edit-client/:id" element={<EditClient/>}/>

<Route path="/reports" element={
     
        <Reports/>
    }/>


    <Route path="/client/:id" element={
  <ProtectedRoute>
    <ClientDetail/>
  </ProtectedRoute>
}/>

<Route path="/call-history" element={
  <ProtectedRoute>
    <CallHistory/>
  </ProtectedRoute>
}/>


<Route path="/exotel-team" element={
  <ProtectedRoute allowedRoles={["admin"]}>
    <ExotelTeam/>
  </ProtectedRoute>
} />

{/* ExotelTeam → IncomingCalls */}
      <Route path="/incoming-calls" element={
        <ProtectedRoute allowedRoles={["admin"]}><IncomingCalls /></ProtectedRoute>
      }/>
     


</Routes>



)

}

export default App