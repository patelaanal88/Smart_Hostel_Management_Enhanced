import { useState } from 'react';
import { View } from 'react-native';
import { Choice, ServiceFeedback, useRefreshControl, wrapChoices } from '../components/serviceUi';
import { Body, Card, Header, Heading, IconTile, ModeLabel, Page, StatusCard } from '../components/ui';
import { useService } from '../hooks/useService';
import { studentApi } from '../services';
import { mealsFor, todayName, weekdays } from '../utils/hostel';

export function MessScreen() {
  const today = todayName();
  const [day, selectDay] = useState(today);
  const menu = useService(studentApi.mess);
  const meals = mealsFor(menu.data ?? [], day);
  const categories = [...new Set(meals.map((meal) => meal.mealType))];
  return (
    <Page belowHeader refreshControl={useRefreshControl(menu.busy && !!menu.data, menu.refresh)}>
      <ModeLabel />
      <Header title="Mess menu" subtitle={`Today is ${today}`} />
      <View style={wrapChoices}>
        {weekdays.map((name) => <Choice key={name} label={name === today ? `${name} · Today` : name}
          selected={name === day} onPress={() => selectDay(name)} />)}
      </View>
      <Heading>{day} menu</Heading>
      <ServiceFeedback busy={menu.busy && !menu.data} error={menu.error} retry={menu.refresh} />
      {categories.map((category) => <Card key={category}>
        <IconTile name="restaurant-outline" />
        <Heading>{category || 'Meal'}</Heading>
        {meals.filter((meal) => meal.mealType === category).map((meal) => <Body key={meal.id}>{meal.itemName}</Body>)}
      </Card>)}
      {menu.data && !categories.length && <StatusCard icon="restaurant-outline" title="No meals listed"
        detail="The hostel has not posted a menu for this day." />}
    </Page>
  );
}
