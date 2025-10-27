import React from 'react'
import { Image, View } from 'react-native'

const EventCardSm = () => {
  return (
    <View>
      <View>
        <Image source={require("@/assets/images/icons/sports/Runbout_Icons__Circuit.png")} className="h-10 w-10" resizeMode="contain" />
      </View>
    </View>
  )
}

export default EventCardSm