import "./Dashboard.css"

function ClientTable({clients,deleteClient}){

return(

<table className="client-table">

<thead>

<tr>

<th>Name</th>
<th>Phone</th>
<th>Status</th>
<th>Next Call</th>
<th>Actions</th>

</tr>

</thead>

<tbody>

{clients.map(c=>(
<tr key={c._id}>

<td>{c.name}</td>
<td>{c.phone}</td>
<td>{c.status}</td>
<td>{c.nextCallDate}</td>

<td>

<button>Edit</button>

<button onClick={()=>deleteClient(c._id)}>
Delete
</button>

</td>

</tr>
))}

</tbody>

</table>

)

}

export default ClientTable