import { useEffect,useState } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

function Reports(){

const [stats,setStats] = useState({})

useEffect(()=>{

fetchStats()

},[])

const fetchStats = async()=>{

const res = await API.get("/dashboard/admin")

setStats(res.data)

}

return(

    <DashboardLayout>

        <div className="p-6">

<h2 className="text-xl mb-4">
Reports
</h2>

<div className="grid grid-cols-4 gap-4">

<div className="bg-white p-4 shadow">

Total Clients: {stats.totalClients}

</div>

<div className="bg-white p-4 shadow">

Total Calls: {stats.totalCalls}

</div>

<div className="bg-white p-4 shadow">

Interested: {stats.interestedClients}

</div>

<div className="bg-white p-4 shadow">

Followups: {stats.followups}

</div>

</div>

</div>
    </DashboardLayout>



)

}

export default Reports