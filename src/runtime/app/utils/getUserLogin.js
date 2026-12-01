export default ()=>{
    const data = extractDataFromAccessToken();
    return {
        UserId:data['uid'],
        ReferenceId:data['o:d'],
        UserType:data['o:t'],
        WebUrl:data['iss'],
        Username:data['usn'],
        UserFirstName:data['o:f'],
        UserLastName:data['o:l'],
        UserCode:data['o:r'],
        UserLogin:data['lgn'],
    }
}


// {
//     "UserId": "fc75f365-6199-4841-b907-87ae9e7ad2ff",
//     "LoginName": "Mengheng",
//     "FirstName": "Mengheng",
//     "LastName": "Bun",
//     "Phone": "",
//     "Email": "",
//     "DateOfBirth": null,
//     "Gender": "Male",
//     "UserType": "Teacher",
//     "ReferenceCode": "EMP00006",
//     "ReferenceId": 6,
//     "ImagePath": "",
//     "Status": 1,
//     "IsDataPermission": null,
//     "IsReportPermission": null,
//     "CreatedBy": "ADMIN",
//     "UpdatedBy": null,
//     "CreatedDate": "2022-11-26T11:07:46.207",
//     "UpdatedDate": null,
//     "RecordCount": 1
// }